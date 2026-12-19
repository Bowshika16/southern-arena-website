"use client";
import { useState } from "react";
import StadiumMap from "./StadiumMap";
import { money } from "@/lib/format";

const WHERE = { vip: "Two centre blocks of the covered main stand", cov: "Six blocks either side of VIP, under the roof", ga: "Behind each goal, and either side of the Group Section in the opposite stand", grp: "Two centre blocks of the opposite stand" };

export default function SeatingPlanView({ cats }) {
  const [on, setOn] = useState(null);
  const choose = (id) => setOn(on === id ? null : id);
  return (
    <div className="flex flex-wrap items-start gap-8">
      <div className="min-w-0 flex-[999_1_560px]"><StadiumMap cats={cats} highlight={on} interactive={false} /></div>
      <div className="flex flex-[1_1_320px] flex-col gap-2.5">
        {cats.map((c) => (
          <button key={c.id} type="button" aria-pressed={on === c.id} onClick={() => choose(c.id)} className={`flex items-center gap-4 rounded-[16px] px-5 py-4 text-left transition-colors duration-200 ${on === c.id ? "bg-mint" : "bg-panel hover:bg-line"}`}>
            <span aria-hidden="true" className="h-12 w-3.5 shrink-0 rounded-full" style={{ background: c.color }} />
            <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold">{c.name}</span><span className="text-[13px] text-muted">{WHERE[c.id]} · {c.total.toLocaleString("en-US")} seats</span></span>
            <span className="text-[15px] font-bold">{c.id === "grp" ? "From " : ""}{money(c.price)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
