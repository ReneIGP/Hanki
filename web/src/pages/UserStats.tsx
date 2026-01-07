import apiClient from "@/cfg/api";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

export interface LetterStat {
    target_letter: string;
    matched_count: number;
    total_count: number;
    match_percentage: number;
}

export interface Label { 
    id: number;
    name: string;
    example_image: string;
    is_active: boolean;
}

export function UserStats() {
    const [stats, setStats] = useState<LetterStat[]>([]);
    const [labels, setLabels] = useState<Label[]>([]);

    useEffect(() => {
        apiClient.get("api/users/stats/").then((response) => {
            setStats(response.data);
        });

        apiClient.get("api/models/labels/?active=true").then((response) => {
            setLabels(response.data.labels);
        });
    }, [])

    const getColor = (percentage: number) => {
        if (percentage >= 80) return "border-green-500";
        if (percentage >= 50) return "border-yellow-500";
        return "border-red-500";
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
                                    "w-30 h-30 text-gray-800 gap-0 border-2",
                                    getColor(data?.match_percentage || 0)
                                )}
                                key={label.id}
                            >
                                <p className="text-xl font-bold capitalize">{label.name}</p>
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
                            </Card>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
