import { RealtimeChannel } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "./supabaseClient";
import { WordLength } from "./api";

export interface RacerPlayer {
  id: string;
  nickname: string;
  avatar: string;
  isHost: boolean;
  ready: boolean;
  currentWord: string;
  stepsCount: number;
  finishedTime: number | null; // seconds
  rank: number | null; // 1, 2, 3...
  isLocal?: boolean;
}

export interface RaceRoomState {
  code: string;
  status: "idle" | "lobby" | "countdown" | "racing" | "podium";
  hostId: string;
  wordLength: WordLength;
  startWord: string;
  targetWord: string;
  estimatedSteps: number;
  startTime: number | null;
  countdown: number;
  players: RacerPlayer[];
  winner: RacerPlayer | null;
}

export type RaceEventCallback = (state: RaceRoomState) => void;

/**
 * Generate a friendly 6-character room code (e.g. RACE49 or J8K2M9)
 */
export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // avoid easily confused 0, O, 1, I
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Realtime Race Room Manager
 * Wraps Supabase Realtime Channels (Presence + Broadcast)
 */
export class RealtimeRaceManager {
  private channel: RealtimeChannel | null = null;
  private roomCode: string = "";
  private localPlayer: RacerPlayer;
  private onStateChange: RaceEventCallback;
  private presencePlayers: Map<string, RacerPlayer> = new Map();
  private state: RaceRoomState;
  private countdownTimer: ReturnType<typeof setInterval> | null = null;
  private graceTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(localPlayer: RacerPlayer, onStateChange: RaceEventCallback) {
    this.localPlayer = { ...localPlayer, isLocal: true };
    this.onStateChange = onStateChange;
    this.state = {
      code: "",
      status: "idle",
      hostId: "",
      wordLength: 4,
      startWord: "",
      targetWord: "",
      estimatedSteps: 4,
      startTime: null,
      countdown: 3,
      players: [this.localPlayer],
      winner: null,
    };
  }

  public updateLocalProfile(nickname: string, avatar: string) {
    this.localPlayer.nickname = nickname;
    this.localPlayer.avatar = avatar;
    if (this.channel && this.state.status !== "idle") {
      this.channel.track({
        id: this.localPlayer.id,
        nickname: this.localPlayer.nickname,
        avatar: this.localPlayer.avatar,
        isHost: this.localPlayer.isHost,
        ready: true,
        currentWord: this.localPlayer.currentWord,
        stepsCount: this.localPlayer.stepsCount,
        finishedTime: this.localPlayer.finishedTime,
        rank: this.localPlayer.rank,
      });
    }
  }

  public getState(): RaceRoomState {
    return { ...this.state };
  }

  private notify() {
    this.onStateChange({ ...this.state });
  }

  /**
   * Create or Join a Realtime Race Room
   */
  public async joinRoom(code: string, isHost: boolean = false, wordLength: WordLength = 4): Promise<boolean> {
    this.roomCode = code.toUpperCase().trim();
    this.localPlayer.isHost = isHost;
    this.localPlayer.currentWord = "";
    this.localPlayer.stepsCount = 0;
    this.localPlayer.finishedTime = null;
    this.localPlayer.rank = null;

    this.state = {
      ...this.state,
      code: this.roomCode,
      status: "lobby",
      hostId: isHost ? this.localPlayer.id : "",
      wordLength,
      players: [this.localPlayer],
      winner: null,
    };

    if (!isSupabaseConfigured || !supabase) {
      // Mock / Offline Single-Device mode for testing
      console.warn("Supabase Realtime not configured. Running in offline lobby mode.");
      this.notify();
      return true;
    }

    // Clean up any existing channel
    await this.leaveRoom();

    const channelName = `wordladder-race:${this.roomCode}`;
    this.channel = supabase.channel(channelName, {
      config: {
        presence: { key: this.localPlayer.id },
        broadcast: { self: false },
      },
    });

    // 1. Presence Sync (tracks all players in room)
    this.channel
      .on("presence", { event: "sync" }, () => {
        if (!this.channel) return;
        const presenceState = this.channel.presenceState<{
          id: string;
          nickname: string;
          avatar: string;
          isHost: boolean;
          ready: boolean;
          currentWord?: string;
          stepsCount?: number;
          finishedTime?: number | null;
          rank?: number | null;
        }>();

        const updatedPlayers: RacerPlayer[] = [];
        let detectedHostId = this.state.hostId;

        Object.values(presenceState).forEach((presences) => {
          presences.forEach((p) => {
            const isLocal = p.id === this.localPlayer.id;
            if (p.isHost && !detectedHostId) {
              detectedHostId = p.id;
            }
            updatedPlayers.push({
              id: p.id,
              nickname: p.nickname || (isLocal ? this.localPlayer.nickname : "Racer"),
              avatar: p.avatar || "⚡",
              isHost: p.isHost ?? false,
              ready: p.ready ?? true,
              currentWord: isLocal ? this.localPlayer.currentWord : (p.currentWord || ""),
              stepsCount: isLocal ? this.localPlayer.stepsCount : (p.stepsCount || 0),
              finishedTime: isLocal ? this.localPlayer.finishedTime : (p.finishedTime ?? null),
              rank: isLocal ? this.localPlayer.rank : (p.rank ?? null),
              isLocal,
            });
          });
        });

        // Ensure local player is included even before presence propagates
        if (!updatedPlayers.some((p) => p.id === this.localPlayer.id)) {
          updatedPlayers.unshift(this.localPlayer);
        }

        this.state.players = updatedPlayers;
        if (detectedHostId) this.state.hostId = detectedHostId;
        this.notify();
      })
      .on("presence", { event: "leave" }, ({ key }) => {
        this.state.players = this.state.players.filter((p) => p.id !== key);
        this.notify();
      });

    // 2. Broadcast Events (Race start, moves, finishes, rematches)
    this.channel
      .on("broadcast", { event: "race_start" }, ({ payload }) => {
        this.handleRemoteStart(payload);
      })
      .on("broadcast", { event: "player_move" }, ({ payload }) => {
        this.handleRemoteMove(payload);
      })
      .on("broadcast", { event: "player_finish" }, ({ payload }) => {
        this.handleRemoteFinish(payload);
      })
      .on("broadcast", { event: "race_rematch" }, ({ payload }) => {
        this.handleRemoteRematch(payload);
      });

    // Subscribe and track presence
    return new Promise((resolve) => {
      this.channel!.subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await this.channel!.track({
            id: this.localPlayer.id,
            nickname: this.localPlayer.nickname,
            avatar: this.localPlayer.avatar,
            isHost: this.localPlayer.isHost,
            ready: true,
            currentWord: "",
            stepsCount: 0,
            finishedTime: null,
            rank: null,
          });
          this.notify();
          resolve(true);
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Supabase Realtime Channel error:", status);
          resolve(false);
        }
      });
    });
  }

  /**
   * Host starts the race: broadcasts puzzle details and triggers countdown
   */
  public startRace(startWord: string, targetWord: string, estimatedSteps: number) {
    if (!this.localPlayer.isHost) return;

    const payload = {
      startWord,
      targetWord,
      estimatedSteps,
      wordLength: this.state.wordLength,
      startTime: Date.now() + 3000, // 3s countdown
    };

    if (this.channel) {
      this.channel.send({
        type: "broadcast",
        event: "race_start",
        payload,
      });
    }

    this.handleRemoteStart(payload);
  }

  private handleRemoteStart(payload: {
    startWord: string;
    targetWord: string;
    estimatedSteps: number;
    wordLength: WordLength;
    startTime: number;
  }) {
    // Reset player state
    if (this.graceTimer) {
      clearTimeout(this.graceTimer);
      this.graceTimer = null;
    }

    this.localPlayer.currentWord = payload.startWord;
    this.localPlayer.stepsCount = 0;
    this.localPlayer.finishedTime = null;
    this.localPlayer.rank = null;

    this.state.startWord = payload.startWord;
    this.state.targetWord = payload.targetWord;
    this.state.estimatedSteps = payload.estimatedSteps;
    this.state.wordLength = payload.wordLength;
    this.state.startTime = payload.startTime;
    this.state.winner = null;
    this.state.players = this.state.players.map((p) => ({
      ...p,
      currentWord: payload.startWord,
      stepsCount: 0,
      finishedTime: null,
      rank: null,
    }));

    // Start 3-second countdown
    this.state.status = "countdown";
    this.state.countdown = 3;
    this.notify();

    if (this.countdownTimer) clearInterval(this.countdownTimer);

    this.countdownTimer = setInterval(() => {
      if (this.state.countdown > 1) {
        this.state.countdown -= 1;
        this.notify();
      } else {
        clearInterval(this.countdownTimer!);
        this.countdownTimer = null;
        this.state.countdown = 0;
        this.state.status = "racing";
        this.notify();
      }
    }, 1000);
  }

  /**
   * Broadcast local player move
   */
  public broadcastMove(word: string, steps: number) {
    this.localPlayer.currentWord = word;
    this.localPlayer.stepsCount = steps;

    this.state.players = this.state.players.map((p) =>
      p.id === this.localPlayer.id ? { ...p, currentWord: word, stepsCount: steps } : p
    );
    this.notify();

    if (this.channel) {
      this.channel.send({
        type: "broadcast",
        event: "player_move",
        payload: {
          playerId: this.localPlayer.id,
          currentWord: word,
          stepsCount: steps,
        },
      });
    }
  }

  private handleRemoteMove(payload: { playerId: string; currentWord: string; stepsCount: number }) {
    this.state.players = this.state.players.map((p) =>
      p.id === payload.playerId
        ? { ...p, currentWord: payload.currentWord, stepsCount: payload.stepsCount }
        : p
    );
    this.notify();
  }

  /**
   * Broadcast local player finish
   */
  public broadcastFinish(elapsedSeconds: number, steps: number) {
    // Determine rank
    const alreadyFinishedCount = this.state.players.filter((p) => p.finishedTime !== null).length;
    const rank = alreadyFinishedCount + 1;

    this.localPlayer.finishedTime = elapsedSeconds;
    this.localPlayer.stepsCount = steps;
    this.localPlayer.rank = rank;
    this.localPlayer.currentWord = this.state.targetWord;

    this.state.players = this.state.players.map((p) =>
      p.id === this.localPlayer.id
        ? { ...p, finishedTime: elapsedSeconds, stepsCount: steps, rank, currentWord: this.state.targetWord }
        : p
    );

    if (!this.state.winner && rank === 1) {
      this.state.winner = this.localPlayer;
    }

    if (this.graceTimer) {
      clearTimeout(this.graceTimer);
      this.graceTimer = null;
    }

    this.state.status = "podium";
    this.notify();

    if (this.channel) {
      this.channel.send({
        type: "broadcast",
        event: "player_finish",
        payload: {
          playerId: this.localPlayer.id,
          elapsedSeconds,
          steps,
          rank,
        },
      });
    }
  }

  private handleRemoteFinish(payload: { playerId: string; elapsedSeconds: number; steps: number; rank: number }) {
    this.state.players = this.state.players.map((p) =>
      p.id === payload.playerId
        ? {
            ...p,
            finishedTime: payload.elapsedSeconds,
            stepsCount: payload.steps,
            rank: payload.rank,
            currentWord: this.state.targetWord,
          }
        : p
    );

    if (!this.state.winner && payload.rank === 1) {
      const winnerPlayer = this.state.players.find((p) => p.id === payload.playerId) || null;
      this.state.winner = winnerPlayer;
    }

    const localHasFinished = this.localPlayer.finishedTime !== null;
    const allFinished =
      this.state.players.length > 0 &&
      this.state.players.every((p) => p.finishedTime !== null);

    if (localHasFinished || allFinished) {
      if (this.graceTimer) {
        clearTimeout(this.graceTimer);
        this.graceTimer = null;
      }
      this.state.status = "podium";
    } else {
      // Local player is still racing: do not cut them off!
      // Start a 30s grace window for remaining players to finish
      if (!this.graceTimer) {
        this.graceTimer = setTimeout(() => {
          if (this.state.status === "racing") {
            this.state.status = "podium";
            this.notify();
          }
        }, 30000);
      }
    }

    this.notify();
  }

  /**
   * Host requests rematch
   */
  public requestRematch() {
    if (!this.localPlayer.isHost) return;

    if (this.channel) {
      this.channel.send({
        type: "broadcast",
        event: "race_rematch",
        payload: {},
      });
    }

    this.handleRemoteRematch({});
  }

  private handleRemoteRematch(_payload: unknown) {
    if (this.graceTimer) {
      clearTimeout(this.graceTimer);
      this.graceTimer = null;
    }
    this.state.status = "lobby";
    this.state.winner = null;
    this.state.players = this.state.players.map((p) => ({
      ...p,
      currentWord: "",
      stepsCount: 0,
      finishedTime: null,
      rank: null,
    }));
    this.notify();
  }

  /**
   * Leave or close room
   */
  public async leaveRoom() {
    if (this.graceTimer) {
      clearTimeout(this.graceTimer);
      this.graceTimer = null;
    }
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
    if (this.channel) {
      await this.channel.unsubscribe();
      this.channel = null;
    }
    this.state.status = "idle";
    this.state.code = "";
    this.state.players = [this.localPlayer];
    this.notify();
  }
}

