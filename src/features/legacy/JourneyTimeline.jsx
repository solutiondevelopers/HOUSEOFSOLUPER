import React from 'react';
import { Code2, Terminal, ClipboardList, Trophy, Sparkles, Building2, Award, Milestone } from 'lucide-react';

export const JourneyTimeline = ({ theme }) => {
  const timelineEvents = [
    {
      date: "July 2025",
      title: "Club Formation & Vision Draft",
      desc: "Solution Developers was officially established as a syndicate of innovators, drafting our core guidelines and code rules.",
      tag: "Initiation",
      icon: Code2
    },
    {
      date: "August 2025",
      title: "First Advanced Whiteboard Session",
      desc: "Launched our first workshop session centering on microservice infrastructure pipelines and distributed cache setups.",
      tag: "Workshop",
      icon: Terminal
    },
    {
      date: "October 2025",
      title: "First Rural Field Tech Survey",
      desc: "Traveled to regional cooperatives to study user accessibility and analyze digital dashboard constraints.",
      tag: "Survey Field",
      icon: ClipboardList
    },
    {
      date: "December 2025",
      title: "Vanguard Hackathon Winner",
      desc: "Claimed first place with our fully automated DevForge CLI project bootstrapper tool.",
      tag: "Hackathon",
      icon: Trophy
    },
    {
      date: "January 2026",
      title: "Era II Presidential Launch",
      desc: "Promoted new leadership boards under Prem Gosawi & Ragini Waghmare to drive advanced platform initiatives.",
      tag: "Leadership Era II",
      icon: Sparkles
    },
    {
      date: "March 2026",
      title: "Active Partnership Protocol",
      desc: "Inked active collaborations with TechCorp Inc. and open-source infrastructure consortia.",
      tag: "Collaboration",
      icon: Building2
    },
    {
      date: "June 2026",
      title: "National Smart India Victory",
      desc: "Clinched the SIH grand prize for Smart Automation, deploying real-time regional dashboard pilots.",
      tag: "Award SIH",
      icon: Award
    },
    {
      date: "July 2026",
      title: "Era III Presidential Board",
      desc: "Inducted Sammed Chaugule & Sneha Jadhav as Era III Presidents, initiating the Solupers Ecosystem update.",
      tag: "Leadership Era III",
      icon: Milestone
    }
  ];

  const lineBg = theme === 'bot' ? 'bg-green-800' : 'bg-amber-500/20';
  const glowColor = theme === 'bot' ? 'rgba(34,197,94,0.3)' : (theme === 'light' ? 'rgba(217,119,6,0.2)' : 'rgba(245,158,11,0.25)');

  return (
    <div className="relative max-w-4xl mx-auto py-16 px-4">
      {/* Timeline line */}
      <div className={`absolute left-4 md:left-1/2 top-0 bottom-0 w-[2px] -translate-x-1/2 ${lineBg} hidden sm:block`} />

      <div className="space-y-12 relative">
        {timelineEvents.map((evt, idx) => {
          const IconComponent = evt.icon;
          const isEven = idx % 2 === 0;

          return (
            <div key={idx} className="flex flex-col sm:flex-row items-start sm:justify-between relative group">
              {/* Timeline dot */}
              <div
                className={`absolute left-4 md:left-1/2 top-1.5 w-6 h-6 rounded-full border-2 -translate-x-1/2 flex items-center justify-center z-10 transition-all duration-300 group-hover:scale-110 ${theme === 'bot'
                  ? 'border-green-500 bg-black text-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]'
                  : (theme === 'light'
                    ? 'border-amber-600 bg-white text-amber-600 shadow-md'
                    : 'border-amber-500 bg-slate-900 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)]')
                  }`}
                style={{ boxShadow: `0 0 12px ${glowColor}` }}
              >
                <div className={`w-2 h-2 rounded-full ${theme === 'bot' ? 'bg-green-500' : 'bg-amber-500'}`} />
              </div>

              {/* Grid content columns */}
              <div className={`w-full sm:w-[45%] pl-12 sm:pl-0 ${isEven ? 'sm:text-right' : 'sm:order-2 sm:text-left'}`}>
                <span className={`inline-block px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2 ${theme === 'bot'
                  ? 'bg-green-950/40 text-green-400 border border-green-800 font-mono'
                  : (theme === 'light'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20')
                  }`}>
                  {evt.date} &bull; {evt.tag}
                </span>

                <h4 className={`text-lg font-extrabold flex items-center gap-2 ${isEven ? 'sm:justify-end' : 'sm:justify-start'
                  } ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')
                  }`}>
                  {!isEven && <IconComponent className="w-4 h-4 text-amber-500 flex-shrink-0" />}
                  {evt.title}
                  {isEven && <IconComponent className="w-4 h-4 text-amber-500 flex-shrink-0" />}
                </h4>

                <p className={`mt-2 text-sm leading-relaxed ${theme === 'bot' ? 'text-green-700 font-mono' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')
                  }`}>
                  {evt.desc}
                </p>
              </div>

              {/* Spacer on the opposite side to balance grid */}
              <div className="hidden sm:block sm:w-[45%]" />
            </div>
          );
        })}
      </div>
    </div>
  );
};
