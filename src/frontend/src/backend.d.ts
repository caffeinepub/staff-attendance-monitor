import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface UserProfile {
    name: string;
    employeeId: string;
}
export interface Record_ {
    staffName: string;
    employeeId: string;
    timestamp: bigint;
    punchType: string;
    photoId: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    deleteRecord(id: string): Promise<void>;
    getAllRecords(): Promise<Array<Record_>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getPunchStatus(employeeId: string): Promise<boolean>;
    getRecord(recordId: string): Promise<Record_>;
    getRecordsByDateRange(startTimestamp: bigint, endTimestamp: bigint): Promise<Array<Record_>>;
    getRecordsByEmployeeId(employeeId: string): Promise<Array<Record_>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    punch(staffName: string, employeeId: string, photoId: string, punchType: string): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
}
