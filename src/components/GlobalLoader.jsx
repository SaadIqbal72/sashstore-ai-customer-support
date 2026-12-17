
import { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot } from "lucide-react";

const GlobalLoaderContext = createContext(null);

export function useGlobalLoader() {
    const context = useContext(GlobalLoaderContext);

    if (!context) {
        throw new Error(
            "useGlobalLoader must be used inside GlobalLoaderProvider"
        );
    }

    return context;
}

export function GlobalLoaderProvider({ children }) {
    const [loadingCount, setLoadingCount] = useState(0);
    const isLoading = loadingCount > 0;

    const startLoading = useCallback(() => {
        setLoadingCount((count) => count + 1);
    }, []);

    const stopLoading = useCallback(() => {
        setLoadingCount((count) => Math.max(0, count - 1));
    }, []);

    const withGlobalLoader = useCallback(async (callback) => {
        startLoading();

        try {
            return await callback();
        } finally {
            stopLoading();
        }
    }, [startLoading, stopLoading]);

    return (
        <GlobalLoaderContext.Provider
            value={{
                isLoading,
                startLoading,
                stopLoading,
                withGlobalLoader,
            }}
        >
            {children}

            <AnimatePresence>
                {isLoading && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#080b18]/85 p-5 backdrop-blur-md"
                    >
                        <div className="relative flex h-28 w-28 items-center justify-center">

                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{
                                    duration: 3,
                                    repeat: Infinity,
                                    ease: "linear",
                                }}
                                className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-violet-400 border-r-blue-400"
                            />

                            <motion.div
                                animate={{ rotate: -360 }}
                                transition={{
                                    duration: 4,
                                    repeat: Infinity,
                                    ease: "linear",
                                }}
                                className="absolute inset-3 rounded-full border-2 border-transparent border-b-cyan-400 border-l-violet-500"
                            />

                            <motion.div
                                animate={{
                                    scale: [1, 1.15, 1],
                                    opacity: [0.7, 1, 0.7],
                                }}
                                transition={{
                                    duration: 1.8,
                                    repeat: Infinity,
                                }}
                                className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-600 text-white shadow-[0_0_40px_rgba(139,92,246,0.55)]"
                            >
                                <Bot size={28} />
                            </motion.div>

                        </div>

                        <motion.h2
                            animate={{ opacity: [0.6, 1, 0.6] }}
                            transition={{
                                duration: 1.5,
                                repeat: Infinity,
                            }}
                            className="mt-7 text-lg font-bold tracking-wide text-white"
                        >
                            SASH AI
                        </motion.h2>

                        <p className="mt-2 text-sm text-slate-400">
                            Processing your request...
                        </p>

                        <div className="mt-5 flex gap-2">
                            {[0, 1, 2].map((dot) => (
                                <motion.span
                                    key={dot}
                                    animate={{
                                        y: [0, -7, 0],
                                        opacity: [0.3, 1, 0.3],
                                    }}
                                    transition={{
                                        duration: 0.8,
                                        repeat: Infinity,
                                        delay: dot * 0.15,
                                    }}
                                    className="h-2 w-2 rounded-full bg-violet-400"
                                />
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </GlobalLoaderContext.Provider>
    );
}
