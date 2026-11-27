import { router } from '@inertiajs/react';
import axios from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface AnswerState {
    option_id: number | null;
    is_doubtful: boolean;
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error';

interface UseCatExamEngineParams {
    sessionUuid: string;
    endsAtMs: number;
    serverNowMs: number;
    initialAnswers: Record<string, AnswerState>;
}

export function useCatExamEngine({
    sessionUuid,
    endsAtMs,
    serverNowMs,
    initialAnswers,
}: UseCatExamEngineParams) {
    const queueKey = `abdipraja_cat_queue_${sessionUuid}`;

    const [answers, setAnswers] = useState<Record<number, AnswerState>>(() => {
        const mapped: Record<number, AnswerState> = {};
        for (const [k, v] of Object.entries(initialAnswers)) {
            mapped[Number(k)] = v;
        }
        // Pulihkan antrean lokal yang mungkin belum tersinkron sebelum reload/offline
        try {
            const raw = window.localStorage.getItem(queueKey);
            if (raw) {
                const pending = JSON.parse(raw) as Record<string, AnswerState>;
                for (const [k, v] of Object.entries(pending)) {
                    mapped[Number(k)] = v;
                }
            }
        } catch {
            // Abaikan jika storage tidak tersedia
        }
        return mapped;
    });

    const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
    const [lastSavedTime, setLastSavedTime] = useState<string>('');
    const [isOnline, setIsOnline] = useState<boolean>(() =>
        typeof navigator !== 'undefined' ? navigator.onLine : true,
    );
    const [submitting, setSubmitting] = useState(false);

    const clockOffsetRef = useRef<number>(serverNowMs - Date.now());
    const endsAtRef = useRef<number>(endsAtMs);
    const submittedRef = useRef<boolean>(false);
    const pendingQueueRef = useRef<Record<number, AnswerState>>({});
    const answersRef = useRef<Record<number, AnswerState>>(answers);

    const computeRemaining = useCallback(() => {
        const serverNowEstimate = Date.now() + clockOffsetRef.current;
        return Math.max(0, Math.floor((endsAtRef.current - serverNowEstimate) / 1000));
    }, []);

    const [remainingSeconds, setRemainingSeconds] = useState<number>(() => computeRemaining());

    const persistQueueToStorage = useCallback(() => {
        try {
            const entries = pendingQueueRef.current;
            if (Object.keys(entries).length === 0) {
                window.localStorage.removeItem(queueKey);
            } else {
                window.localStorage.setItem(queueKey, JSON.stringify(entries));
            }
        } catch {
            // Abaikan batas kuota browser
        }
    }, [queueKey]);

    const sendSingleAnswer = useCallback(
        async (questionId: number, state: AnswerState): Promise<boolean> => {
            try {
                const response = await axios.post(route('student.cat.answer', sessionUuid), {
                    question_id: questionId,
                    question_option_id: state.option_id,
                    is_doubtful: state.is_doubtful,
                });

                if (response.data?.server_now_ms) {
                    clockOffsetRef.current = response.data.server_now_ms - Date.now();
                }
                if (response.data?.saved_at) {
                    setLastSavedTime(response.data.saved_at);
                }

                delete pendingQueueRef.current[questionId];
                persistQueueToStorage();
                return true;
            } catch (err: unknown) {
                if (axios.isAxiosError(err) && err.response?.status === 409 && err.response.data?.expired) {
                    window.localStorage.removeItem(queueKey);
                    const target = err.response.data.redirect_url || route('student.cat.result', sessionUuid);
                    router.visit(target, { replace: true });
                    return true;
                }
                pendingQueueRef.current[questionId] = state;
                persistQueueToStorage();
                return false;
            }
        },
        [persistQueueToStorage, queueKey, sessionUuid],
    );

    const flushPendingQueue = useCallback(async () => {
        const entries = Object.entries(pendingQueueRef.current);
        if (entries.length === 0) {
            return true;
        }
        setSaveStatus('saving');
        let allOk = true;
        for (const [qIdStr, state] of entries) {
            const ok = await sendSingleAnswer(Number(qIdStr), state);
            if (!ok) {
                allOk = false;
            }
        }
        setSaveStatus(allOk ? 'saved' : navigator.onLine ? 'error' : 'offline');
        return allOk;
    }, [sendSingleAnswer]);

    const saveAnswer = useCallback(
        (questionId: number, patch: Partial<AnswerState>) => {
            const current = answersRef.current[questionId] ?? { option_id: null, is_doubtful: false };
            const next: AnswerState = { ...current, ...patch };
            const updated = { ...answersRef.current, [questionId]: next };
            answersRef.current = updated;
            setAnswers(updated);

            // Enqueue & fire autosave ke server secara asinkron di luar updater state
            pendingQueueRef.current[questionId] = next;
            persistQueueToStorage();
            setSaveStatus(navigator.onLine ? 'saving' : 'offline');

            void sendSingleAnswer(questionId, next).then((ok) => {
                if (ok && Object.keys(pendingQueueRef.current).length === 0) {
                    setSaveStatus('saved');
                } else if (!ok) {
                    setSaveStatus(navigator.onLine ? 'error' : 'offline');
                }
            });
        },
        [persistQueueToStorage, sendSingleAnswer],
    );

    const submitExam = useCallback(async () => {
        if (submittedRef.current) {
            return;
        }
        submittedRef.current = true;
        setSubmitting(true);

        // Pastikan seluruh jawaban yang masih mengantre terkirim sebelum submit final
        try {
            await flushPendingQueue();
            window.localStorage.removeItem(queueKey);
        } catch {
            // Tetap lanjut submit ke server
        }

        router.post(
            route('student.cat.submit', sessionUuid),
            {},
            {
                replace: true,
                onError: () => {
                    submittedRef.current = false;
                    setSubmitting(false);
                },
            },
        );
    }, [flushPendingQueue, queueKey, sessionUuid]);

    // Pulihkan antrean lokal yang ada saat mount
    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(queueKey);
            if (raw) {
                const parsed = JSON.parse(raw) as Record<string, AnswerState>;
                for (const [k, v] of Object.entries(parsed)) {
                    pendingQueueRef.current[Number(k)] = v;
                }
                void flushPendingQueue();
            }
        } catch {
            // Abaikan
        }
    }, [flushPendingQueue, queueKey]);

    // Listener status koneksi internet (online/offline recovery)
    useEffect(() => {
        const onOnline = () => {
            setIsOnline(true);
            void flushPendingQueue();
        };
        const onOffline = () => {
            setIsOnline(false);
            setSaveStatus('offline');
        };

        window.addEventListener('online', onOnline);
        window.addEventListener('offline', onOffline);

        return () => {
            window.removeEventListener('online', onOnline);
            window.removeEventListener('offline', onOffline);
        };
    }, [flushPendingQueue]);

    // Countdown tick setiap 1 detik berbasis waktu server + auto-submit tepat waktu
    useEffect(() => {
        const interval = window.setInterval(() => {
            const nextSec = computeRemaining();
            setRemainingSeconds(nextSec);

            if (nextSec <= 0 && !submittedRef.current) {
                window.clearInterval(interval);
                void submitExam();
            }
        }, 1000);

        return () => window.clearInterval(interval);
    }, [computeRemaining, submitExam]);

    // Sinkronisasi heartbeat & koreksi waktu ke server setiap 30 detik
    useEffect(() => {
        const syncInterval = window.setInterval(async () => {
            if (!navigator.onLine || submittedRef.current) {
                return;
            }
            try {
                const res = await axios.get(route('student.cat.sync', sessionUuid));
                if (res.data?.finished && res.data?.redirect_url) {
                    window.localStorage.removeItem(queueKey);
                    router.visit(res.data.redirect_url, { replace: true });
                    return;
                }
                if (res.data?.server_now_ms) {
                    clockOffsetRef.current = res.data.server_now_ms - Date.now();
                }
                if (res.data?.ends_at_ms) {
                    endsAtRef.current = res.data.ends_at_ms;
                }
                setRemainingSeconds(computeRemaining());
                await flushPendingQueue();
            } catch {
                // Akan dicoba ulang pada siklus berikutnya
            }
        }, 30000);

        return () => window.clearInterval(syncInterval);
    }, [computeRemaining, flushPendingQueue, queueKey, sessionUuid]);

    return {
        answers,
        remainingSeconds,
        saveStatus,
        lastSavedTime,
        isOnline,
        submitting,
        saveAnswer,
        flushPendingQueue,
        submitExam,
    };
}
