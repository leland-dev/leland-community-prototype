// Entry points from the Summary tab into the other tabs: a "Details" button
// for the cards that already preview a tab, and three short preview cards for
// the tabs the Summary doesn't otherwise show (Your plan, Sentiment). The figures are the ones those tabs show.
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "../../components/Button";
import { CardFooter } from "../AssessmentPlan";

const BASE = "/assessment-plan/admin";

// The white rounded button at the bottom-left of a preview card.
export function DetailsLink({
  to,
  size = "md",
  children = "Details",
}: {
  to: string;
  size?: "sm" | "md";
  children?: ReactNode;
}) {
  const navigate = useNavigate();
  // A card can appear on the tab its own button points to; no button there.
  const here = useLocation().pathname === `${BASE}/${to}`;
  if (here) return null;
  return (
    <Button
      size={size}
      variant="outline"
      rounded="rounded-full"
      className="rp-cta"
      onClick={() => navigate(`${BASE}/${to}`)}
    >
      {children}
    </Button>
  );
}

const MOVES = [
  {
    title: "Pair each team with a champion",
    body: "22 people already have AI running on its own, across Engineering, Growth, Product, Sales and Community.",
  },
  {
    title: "Clear the top blocker: not sure where to start",
    body: "Named by 24 people so far.",
  },
];

const FEEL = [
  {
    stat: "7",
    unit: "of 10",
    title: "Confidence",
    body: "The median of people's own rating.",
  },
  {
    stat: "62%",
    unit: "agree",
    title: "Feel set up to succeed",
    body: "Lowest: where to get help, 34%.",
  },
  {
    stat: "10%",
    unit: "",
    title: "Say AI makes more work than it saves",
    body: "4 of the 41 who use AI.",
  },
];

function Header({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h2 className="sec-h">{title}</h2>
      <p>{sub}</p>
    </div>
  );
}

export function TabPreviews() {
  return (
    <>
      <section id="preview-sentiment" className="sec">
        <Header
          title="Sentiment & culture"
          sub="How people say they feel about using AI at work."
        />
        <div className="grid grid-cols-1 gap-y-6 sm:grid-cols-3 sm:divide-x sm:divide-gray-stroke">
          {FEEL.map((f) => (
            <div
              key={f.title}
              className="flex flex-col gap-1 sm:px-6 sm:first:pl-0 sm:last:pr-0"
            >
              <span className="flex items-baseline gap-1.5">
                <span className="font-serif text-[40px] font-medium leading-none text-gray-dark">
                  {f.stat}
                </span>
                {f.unit && (
                  <span className="text-[14px] text-[#767676]">{f.unit}</span>
                )}
              </span>
              <span className="pt-2 text-[15px] font-semibold leading-[1.35] text-gray-dark">
                {f.title}
              </span>
              <span className="text-[13px] leading-[1.45] text-gray-light">
                {f.body}
              </span>
            </div>
          ))}
        </div>
        <CardFooter>
          <DetailsLink to="sentiment" />
        </CardFooter>
      </section>

      <section id="preview-plan" className="sec">
        <Header
          title="Your organization plan"
          sub="Where the work points, what is in the way, and the moves for the next 90 days."
        />
        <div className="flex flex-col gap-5 rounded-2xl bg-gray-hover p-6">
          <span className="font-serif text-[22px] font-medium leading-[1.25] text-gray-dark">
            Go deep where the gaps are, and let your power users lead.
          </span>
          <ol className="m-0 grid list-none grid-cols-1 gap-x-10 gap-y-5 p-0 sm:grid-cols-2">
            {MOVES.map((m, i) => (
              <li key={m.title} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-[12px] font-semibold text-gray-light">
                  {i + 1}
                </span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="text-[15px] font-semibold leading-[1.35] text-gray-dark">
                    {m.title}
                  </span>
                  <span className="text-[13px] leading-[1.45] text-gray-light">
                    {m.body}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <CardFooter>
          <DetailsLink to="plan" />
        </CardFooter>
      </section>
    </>
  );
}
