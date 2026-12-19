import Steps from "@/components/Steps";
import TicketDetailsForm from "@/components/TicketDetailsForm";

export const metadata = { title: "Ticket details" };
export default function Page() { return <><Steps current={2} /><TicketDetailsForm /></>; }
