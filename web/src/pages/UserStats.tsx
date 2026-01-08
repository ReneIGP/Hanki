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

    return (
        <div>
            <h1 className="text-3xl font-bold mb-4 capitalize">User Statistics</h1>
            <div className="flex w-full items-center justify-center pb-4">
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-4 place-items-center">
                    {labels.map((label) => {
                        const data = stats.find((s) => 
                            s.target_letter.toLowerCase().trim() === label.name.toLowerCase().trim()
                        );

                        return (
                            <Card
                                className={cn(
                                    "w-35 h-35 text-gray-800 gap-0 border-2",
                                    getColor(data?.match_percentage || 0)
                                )}
                                key={label.id}
                            >
                                <p className="text-xl font-bold truncate p-1">{label.name}</p>
                                <p>{data ? `${data.matched_count}/${data.total_count}` : "0/0"}</p>
                                <p>
                                    {data
                                        ? new Intl.NumberFormat("en-US", {
                                              style: "percent",
                                              minimumFractionDigits: 2, // Minimum decimal places
                                              maximumFractionDigits: 2, // Maximum decimal places
                                          }).format(data.match_percentage / 100)
                                        : "-%"}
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
