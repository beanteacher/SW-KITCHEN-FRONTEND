"use client";

import { useId } from "react";
import type { PolicyBlock, PolicyDocument } from "../model/policyDocument";

interface Props {
  policy: PolicyDocument;
}

// 구역이 많은 본문(이용약관·개인정보 처리방침)만 목차를 둔다
const TOC_MIN_PARTS = 6;

// 약관·동의 본문. 바닥글에서 여는 화면과 가입 창이 같이 쓴다
export default function PolicyBody({ policy }: Props) {
  const id = useId();

  // 주소를 바꾸지 않고 그 구역 제목으로 옮긴다
  const goTo = (index: number) => {
    const heading = document.getElementById(`${id}-${index}`);
    heading?.scrollIntoView();
    heading?.focus({ preventScroll: true });
  };

  return (
    <article className="text-sm leading-[1.7] break-keep text-[#333] wrap-anywhere">
      {policy.parts.length >= TOC_MIN_PARTS && (
        <details>
          <summary className="w-fit cursor-pointer py-1.5 font-semibold text-black">목차</summary>
          <ol className="columns-[240px]">
            {policy.parts.map((part, index) => (
              <li key={part.title}>
                <button
                  type="button"
                  onClick={() => goTo(index)}
                  className="min-h-[34px] text-left underline-offset-3 hover:text-black hover:underline"
                >
                  {part.title}
                </button>
              </li>
            ))}
          </ol>
        </details>
      )}
      {policy.parts.map((part, index) => (
        <section key={part.title} className="mt-7 space-y-2 first:mt-0">
          <h2
            id={`${id}-${index}`}
            tabIndex={-1}
            className="scroll-mt-4 text-base leading-normal font-bold text-black outline-none"
          >
            {part.title}
          </h2>
          {part.blocks.map((block, blockIndex) => (
            <Block key={blockIndex} block={block} />
          ))}
        </section>
      ))}
    </article>
  );
}

function Block({ block }: { block: PolicyBlock }) {
  if (typeof block === "string") return <p>{block}</p>;
  if (Array.isArray(block)) {
    return (
      <ul className="list-disc space-y-1 pl-[18px]">
        {block.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  return (
    // 좁은 화면에서는 줄마다 세로로 쌓고 칸 이름을 왼쪽에 둔다. 표의 뜻은 role 로 남긴다
    <table
      role="table"
      className="block w-full border-t border-t-black text-[13px] leading-[1.6] sm:table"
    >
      <thead role="rowgroup" className="sr-only sm:not-sr-only sm:table-header-group">
        <tr role="row">
          {block.head.map((name) => (
            <th
              key={name}
              role="columnheader"
              scope="col"
              className="border-b border-[#ebebeb] bg-[#f7f7f7] px-3 py-2.5 text-left font-semibold whitespace-nowrap text-black"
            >
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="block sm:table-row-group">
        {block.rows.map((row) => (
          <tr
            key={row[0]}
            role="row"
            className="block border-b border-[#ebebeb] py-2.5 sm:table-row sm:py-0"
          >
            {row.map((cell, index) => (
              <td
                key={block.head[index]}
                role="cell"
                className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 py-0.5 align-top sm:table-cell sm:border-b sm:border-[#ebebeb] sm:px-3 sm:py-2.5"
              >
                <span aria-hidden className="text-[#666] sm:hidden">
                  {block.head[index]}
                </span>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
