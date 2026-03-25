import React from 'react';
import { Wind, Heart, ShieldCheck, ChevronRight } from 'lucide-react';

export const HealthTips: React.FC = () => {
  const tips = [
    {
      title: "Improve SpO2 Levels",
      icon: <Wind className="w-5 h-5 text-blue-400" />,
      items: [
        "Practice deep breathing exercises (Pranayama).",
        "Maintain an upright posture to allow better lung expansion.",
        "Stay hydrated to help blood carry oxygen more efficiently.",
        "Spend time in well-ventilated areas with fresh air."
      ]
    },
    // {
    //   title: "Manage Blood Pressure",
    //   icon: <Heart className="w-5 h-5 text-red-400" />,
    //   items: [
    //     "Reduce sodium (salt) intake in your daily diet.",
    //     "Engage in at least 30 minutes of moderate physical activity.",
    //     "Practice stress-reduction techniques like meditation.",
    //     "Monitor your BP regularly at the same time each day."
    //   ]
    // },
    {
      title: "General Wellness",
      icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />,
      items: [
        "Adhere strictly to your prescribed medication schedule.",
        "Maintain a balanced diet rich in fruits and vegetables.",
        "Ensure 7-9 hours of quality sleep every night.",
        "Keep your emergency contacts updated in the app."
      ]
    }
  ];

  return (
    <div className="space-y-4 pb-4">
      <h3 className="text-xs font-bold uppercase tracking-widest text-white/40 px-1">Health & Wellness Tips</h3>
      <div className="space-y-3">
        {tips.map((section, idx) => (
          <div key={idx} className="bg-[#1a1d23] rounded-2xl border border-white/5 overflow-hidden">
            <div className="p-4 flex items-center gap-3 border-b border-white/5 bg-white/[0.02]">
              {section.icon}
              <h4 className="text-sm font-bold tracking-tight">{section.title}</h4>
            </div>
            <div className="p-4 space-y-2">
              {section.items.map((item, i) => (
                <div key={i} className="flex items-start gap-2">
                  <ChevronRight className="w-3 h-3 text-emerald-500 mt-1 shrink-0" />
                  <p className="text-xs text-white/60 leading-relaxed">{item}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
