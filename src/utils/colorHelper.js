import userApi from "../api/userApi";
export const colors = async () => {
    const response = await userApi.get("/api/colors");
    const data = response?.data?.data || [];
    return data;
}