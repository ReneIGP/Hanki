import apiClient from "../cfg/api";

export interface TrainedModel {
    id: number;
    name: string;
}

interface GetModelsResponse {
    models: TrainedModel[];
}

export async function getModels(): Promise<TrainedModel[]> {
    const response = await apiClient.get<GetModelsResponse>("/api/models/");
    return response.data.models;
}
