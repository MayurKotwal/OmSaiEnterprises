import type { WheelEvent } from "react";
import type { TextFieldProps } from "@mui/material/TextField";

/** Use with type="text" on amount fields — avoids wheel changing values and large-number quirks. */
export const decimalInputSlotProps: TextFieldProps["slotProps"] = {
  htmlInput: {
    inputMode: "decimal",
    onWheel: (e: WheelEvent<HTMLInputElement>) => {
      e.currentTarget.blur();
    },
  },
};
