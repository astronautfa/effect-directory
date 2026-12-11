const statefulIconClassName =
  "inline-grid shrink-0 align-middle *:col-start-1 *:row-start-1";

const statefulIconItemClassName =
  "relative grid place-items-center transition-[scale,opacity] duration-ui ease-ui-out motion-reduce:transition-none";

const statefulIconStateClassNames = {
  active: "scale-100 opacity-100",
  inactive: "scale-50 opacity-0",
} as const;

const checkboxStateIconClassName = "inline-grid size-3.5 shrink-0";

const checkboxCheckClassName =
  "col-start-1 row-start-1 size-full opacity-0 transition-[opacity,stroke-dashoffset] duration-ui-fast [stroke-dasharray:32] [stroke-dashoffset:32] group-data-checked/check-indicator:opacity-100 group-data-checked/check-indicator:delay-75 group-data-checked/check-indicator:[stroke-dashoffset:0] motion-reduce:transition-none";

export {
  checkboxCheckClassName,
  checkboxStateIconClassName,
  statefulIconClassName,
  statefulIconItemClassName,
  statefulIconStateClassNames,
};
