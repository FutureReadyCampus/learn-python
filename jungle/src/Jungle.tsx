import { Adventure } from "./Adventure";
import { useContext, type ReactNode } from "react";
import { Trip } from "./Trip";
import "./jungle.css";

export function Jungle({
  stage,
  image,
  place,
  topic,
  mission,
  story,
  children,
}: {
  stage: number;
  image: string;
  place: string;
  topic: string;
  mission: string;
  story: readonly string[];
  children: ReactNode;
}) {
  const { exit, reduced } = useContext(Trip);
  return (
    <Adventure
      index={Math.min(stage, 2)}
      finished={stage === 3}
      reduced={reduced}
      round={place}
      topic={topic}
      mission={mission}
      story={story}
      image={image}
      exit={exit}
    >
      {children}
    </Adventure>
  );
}
