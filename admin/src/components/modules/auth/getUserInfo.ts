/* eslint-disable @typescript-eslint/no-explicit-any */
"use server"

import { serverFetch } from "@/lib/server-fetch";
import { UserInfo } from "@/types/user.interface";


export const getUserInfo = async (): Promise<UserInfo | any> => {
    try {

        // Not cached: it carries the user's permissions, and a 3-minute cache
        // meant a role edited on Roles & Permissions took minutes to show.
        const response = await serverFetch.get("/api/v1/auth/me", {
            cache: "no-store",
        })

        const result = await response.json();
        console.log("user : ", result);
        if (result.success && result.data) {
            const userInfo: UserInfo = {
                name: result.data.name || result.data.admin?.name || result.data.customer?.name || result.data.shopManager?.name || result.data.mediaManager?.name || "Unknown User",
                ...result.data
            };

            return userInfo;
        }

        return null;
    } catch (error: any) {
        console.log(error);
        return null;
    }

}
