import React from "react";
import { Nav } from "@/components/landing/Nav";
import { Hero } from "@/components/landing/Hero";
import { Stats } from "@/components/landing/Stats";
import { ChatDemo } from "@/components/landing/ChatDemo";
import { Authority } from "@/components/landing/Authority";
import { Features } from "@/components/landing/Features";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { DocPreview } from "@/components/landing/DocPreview";
import { Pricing } from "@/components/landing/Pricing";
import { Footer } from "@/components/landing/Footer";

export function Landing() {
  return (
    <div className="App relative">
      <div className="weave" aria-hidden="true" />
      <div className="blueprint" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
      <Nav />
      <main className="relative z-[2]">
        <Hero />
        <Stats />
        <ChatDemo />
        <Authority />
        <Features />
        <HowItWorks />
        <DocPreview />
        <Pricing />
      </main>
      <div className="relative z-[2]">
        <Footer />
      </div>
    </div>
  );
}
