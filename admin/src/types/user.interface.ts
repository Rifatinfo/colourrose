import { UserRole } from "@/lib/auth-utils";
import { IAdmin } from "./admin.interface";
import { ICustomer } from "./customer.interface";
import { IMediaManager } from "./media-manager.interface";
import { IShopManager } from "./shop-manager.interface";


export interface UserInfo {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    needPasswordChange: boolean;
    status: "ACTIVE" | "BLOCKED" | "DELETED";
    admin?: IAdmin;
    customer?: ICustomer;
    shopManager?: IShopManager;
    mediaManager?: IMediaManager;
    /** From the Role assigned on Roles & Permissions; null for customers. */
    access?: {
        fullAccess: boolean;
        roleName: string | null;
        permissions: Record<string, string[]>;
    } | null;

    createdAt: string;
    updatedAt: string;
}