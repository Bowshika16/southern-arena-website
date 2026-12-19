import Steps from "@/components/Steps";
import BookingSummary from "@/components/BookingSummary";

export const metadata = { title: "Booking summary" };
export default function Page() { return <><Steps current={3} /><BookingSummary /></>; }
