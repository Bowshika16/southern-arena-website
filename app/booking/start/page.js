import Steps from "@/components/Steps";
import StartBooking from "@/components/StartBooking";

export const metadata = { title: "Holding your tickets" };
export default function Page() { return <><Steps current={5} /><StartBooking /></>; }
