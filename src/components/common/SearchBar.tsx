import { useState, type InputHTMLAttributes, type Ref } from "react";
import search24Icon from "@/assets/etc/search24Icon.svg";
import textfieldDelete20Icon from "@/assets/etc/textfieldDelete20Icon.svg";

// Search Bar(Bars · lg) — 피그마 10201-47961
// 흰 바탕·1px 테두리·둥글기 8·안쪽 12, 16px 500, 오른쪽 검색 아이콘 24(간격 4)
// - Default: 테두리 #E4E4E4, 안내 문구 #A1A3A5
// - Focused: 테두리 #56585A
// - Entering Query(포커스 + 입력 있음): 테두리 #56585A, 글자 #242628, 지우기 아이콘 20(#BABCBE) 표시
// - Entered(포커스 없음 + 입력 있음): 테두리 #E4E4E4, 글자 #242628
type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "size"> & {
  value: string;
  onValueChange: (value: string) => void;
  /** 높이(px) — 기본 40, 모달 검색창은 48 */
  height?: 40 | 48;
  className?: string;
  inputRef?: Ref<HTMLInputElement>;
};

export default function SearchBar({
  value,
  onValueChange,
  height = 40,
  className = "",
  inputRef,
  placeholder = "검색어를 입력하세요.",
  onFocus,
  onBlur,
  ...rest
}: Props) {
  const [focused, setFocused] = useState(false);
  const hasValue = value.length > 0;
  return (
    <label
      className={`flex w-full shrink-0 items-center gap-1 overflow-hidden rounded-md border bg-white p-3 transition-colors ${
        height === 48 ? "h-12" : "h-10"
      } ${focused ? "border-[#56585A]" : "border-[#E4E4E4]"} ${className}`}
    >
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[16px] font-medium leading-[1.5] tracking-[-0.08px] text-[#242628] caret-[#56585A] outline-none placeholder:text-[#A1A3A5]"
        {...rest}
      />
      {focused && hasValue && (
        <button
          type="button"
          aria-label="지우기"
          // 포커스를 잃기 전에 지우도록 mousedown 에서 처리
          onMouseDown={(e) => {
            e.preventDefault();
            onValueChange("");
          }}
          className="flex size-5 shrink-0 items-center justify-center"
        >
          <img src={textfieldDelete20Icon} alt="" className="size-5" />
        </button>
      )}
      <img src={search24Icon} alt="" className="size-6 shrink-0" />
    </label>
  );
}
