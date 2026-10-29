"use client";

import React, { useState } from "react";
import { Calendar, ChevronDown, Check } from "lucide-react";
import { useApp, AS_OF_PRESETS } from "./AppContext";

export function AsOfControl() {
  const { asOfDate, setAsOfDate } = useApp();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  return (
    <div className="relative inline-block text-left">
      <div className="flex items-center gap-1.5 bg-[#F1EFEA] border border-[#CDC9C0] rounded-md px-2.5 py-1 text-xs">
        <Calendar className="w-3.5 h-3.5 text-[#5C5C66]" />
        <span className="text-[#5C5C66] font-medium">As-of Date:</span>
        <input
          type="date"
          value={asOfDate}
          onChange={(e) => setAsOfDate(e.target.value)}
          className="bg-transparent font-mono font-semibold text-[#1B1B1F] focus:outline-hidden text-xs cursor-pointer"
        />
        <button
          type="button"
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="ml-1 p-0.5 hover:bg-[#E7E4DC] rounded text-[#5C5C66] hover:text-[#1B1B1F]"
          title="Select milestone preset"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {dropdownOpen && (
        <div className="absolute right-0 mt-1 w-80 bg-white border border-[#E4E2DC] rounded-lg shadow-lg z-50 py-2">
          <div className="px-3 py-1.5 border-b border-[#E4E2DC] text-xs font-semibold text-[#5C5C66] uppercase tracking-wider">
            Corpus As-Of Milestones
          </div>
          {AS_OF_PRESETS.map((preset) => {
            const isSelected = preset.date === asOfDate;
            return (
              <button
                key={preset.date}
                type="button"
                onClick={() => {
                  setAsOfDate(preset.date);
                  setDropdownOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs hover:bg-[#F7F6F3] flex items-start justify-between transition-colors ${
                  isSelected ? "bg-[#EEF2FF] text-[#2B3A8C]" : "text-[#1B1B1F]"
                }`}
              >
                <div>
                  <div className="font-semibold flex items-center gap-1.5">
                    <span>{preset.label}</span>
                    <span className="font-mono text-[11px] text-[#5C5C66]">({preset.date})</span>
                  </div>
                  <div className="text-[11px] text-[#5C5C66] mt-0.5">{preset.description}</div>
                </div>
                {isSelected && <Check className="w-4 h-4 text-[#2B3A8C] shrink-0 mt-0.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
