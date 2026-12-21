import React, { useMemo, useState } from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import type { MonthModalProps } from "@/types/Main";

const MonthModal: React.FC<MonthModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  dateList,
}) => {
  const [selectedYear, setSelectedYear] = useState<number>(() => {
    const latest = dateList?.[0];
    return latest ? parseInt(latest.split("-")[0]) : new Date().getFullYear();
  });

  const groupedByYear = useMemo(() => {
    const result: Record<string, string[]> = {};
    dateList.forEach((date) => {
      const [year, month] = date.split("-");
      if (!result[year]) result[year] = [];
      result[year].push(month);
    });
    return result;
  }, [dateList]);

  const years = Object.keys(groupedByYear).sort(
    (a, b) => parseInt(b) - parseInt(a)
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-scrim" onClick={onClose}></div>

      <div className="border border-line-normal-alternative relative p-4 bg-white shadow-xl rounded-xl w-125 h-110">
        <div className="flex items-center justify-between mb-4">
          <h2 className="typo-title-xl text-tx-default">기간</h2>

          <button onClick={onClose}>
            <Icon icon="formkit:close" className="h-6 w-8 text-tx-neutral" />
          </button>
        </div>

        <div className="flex gap-6">
          {years.map((year) => (
            <button
              key={year}
              onClick={() => setSelectedYear(parseInt(year))}
              className={`pb-2 typo-title-md ${
                selectedYear === parseInt(year)
                  ? "text-tx-default border-b-2 border-line-default"
                  : "text-tx-alt"
              }`}
            >
              {year}
            </button>
          ))}
        </div>

        <div className="flex flex-col flex-wrap gap-3 pt-4 overflow-y-auto">
          {groupedByYear[selectedYear]?.map((month) => (
            <p
              key={`${selectedYear}-${month}`}
              onClick={() => {
                onSelect(`${selectedYear}-${month}`);
                onClose();
              }}
              className="typo-title-sm text-tx-neutral cursor-pointer "
            >
              {parseInt(month)}월
            </p>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MonthModal;
