import Steps from "@/components/Steps";
import StartBooking from "@/components/StartBooking";
import { config } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Holding your tickets" };
export default function Page() { return <><Steps current={5} /><StartBooking preview={config.confirmationPreview} /></>; }
