import apiClient from "@/cfg/api";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import type { LetterStat } from "@/types/LetterStat";
import type { Label } from "@/types/label";

export function UserStats() {
    const [stats, setStats] = useState<LetterStat[]>([]);
    const [labels, setLabels] = useState<Label[]>([]);
    const [hovered, setHovered] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [statsRes, labelsRes] = await Promise.all([
                    apiClient.get("api/users/stats/"),
                    apiClient.get("api/models/labels/?active=true"),
                ]);
                console.log("Stats data:", statsRes.data);
                console.log("Labels data:", labelsRes.data);
                setStats(statsRes.data);
                setLabels(labelsRes.data.labels);
            } catch (error) {
                console.error("Error fetching data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const statFor = (letter: string) =>
        stats.find((s) => s.target_letter === letter);  // Changed from s.letter to s.target_letter

    const ringColor = (pct: number) => {
        if (pct >= 80) return "stroke-emerald-500";
        if (pct >= 50) return "stroke-amber-400";
        return "stroke-rose-500";
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center text-lg">
                Loading statistics…
            </div>
        );
    }

    return (
        <div className="p-8 max-w-7xl mx-auto">
            <h1 className="text-3xl font-semibold mb-8">User Statistics</h1>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                {labels.map((label) => {
                    const data = statFor(label.name);
                    const pct = data?.match_percentage ?? 0;

                    return (
                        <Card
                            key={label.id}
                            onMouseEnter={() => setHovered(label.name)}
                            onMouseLeave={() => setHovered(null)}
                            className={cn(
                                "relative p-6 h-44 cursor-pointer transition-all",
                                "hover:shadow-xl hover:-translate-y-1",
                                hovered === label.name && "ring-2 ring-primary"
                            )}
                        >
                            <div className="absolute inset-0 flex items-center justify-center">
                                <svg className="w-24 h-24 -rotate-90">
                                    <circle
                                        cx="48"
                                        cy="48"
                                        r="40"
                                        strokeWidth="8"
                                        className="stroke-muted fill-none"
                                    />
                                    <circle
                                        cx="48"
                                        cy="48"
                                        r="40"
                                        strokeWidth="8"
                                        strokeDasharray={251}
                                        strokeDashoffset={251 - (pct / 100) * 251}
                                        className={cn(
                                            "fill-none transition-all duration-700",
                                            ringColor(pct)
                                        )}
                                    />
                                </svg>
                            </div>

                            <div className="relative z-10 flex flex-col items-center justify-center h-full">
                                <p className="text-2xl font-bold uppercase">
                                    {label.name}
                                </p>
                                <p className="text-sm text-muted-foreground mt-1">
                                    {data
                                        ? `${data.matched_count} / ${data.total_count} correct`
                                        : "No guesses"}
                                </p>
                                <p className="text-lg font-medium mt-2">
                                    {pct.toFixed(2)}%
                                </p>
                            </div>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
}