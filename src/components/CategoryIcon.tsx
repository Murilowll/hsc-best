"use client";

import React from "react";
import { Gem, Lightbulb, Trophy, Users } from "lucide-react";
import { CategoryInfo } from "@/lib/constants";

export function CategoryIcon({
  name,
  className = "w-6 h-6",
}: {
  name: CategoryInfo["iconName"];
  className?: string;
}) {
  switch (name) {
    case "Trophy":
      return <Trophy className={className} />;
    case "Lightbulb":
      return <Lightbulb className={className} />;
    case "Users":
      return <Users className={className} />;
    case "Gem":
      return <Gem className={className} />;
  }
}

