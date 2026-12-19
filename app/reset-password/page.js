import ResetForm from "@/components/ResetForm";
export const metadata = { title: "Set a new password" };
export default async function ResetPage({ searchParams }) { return <ResetForm token={String((await searchParams).token || "")} />; }
