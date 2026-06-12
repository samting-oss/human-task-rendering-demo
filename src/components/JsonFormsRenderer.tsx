"use client";

/**
 * Actual JSONForms rendering — imported dynamically (ssr: false) from TaskForm.
 * Keeping MUI + emotion imports here avoids any SSR hydration issues.
 */

import { useState } from "react";
import { JsonForms } from "@jsonforms/react";
import type { UISchemaElement } from "@jsonforms/core";
import { materialRenderers, materialCells } from "@jsonforms/material-renderers";
import { ThemeProvider, createTheme } from "@mui/material/styles";

const darkTheme = createTheme({ palette: { mode: "dark" } });

interface Props {
  schema: object;
  uischema?: UISchemaElement;
  initialData: Record<string, unknown>;
  readonly?: boolean;
  onDataChange: (data: Record<string, unknown>) => void;
}

export default function JsonFormsRenderer({
  schema,
  uischema,
  initialData,
  readonly = false,
  onDataChange,
}: Props) {
  const [data, setData] = useState<Record<string, unknown>>(initialData);

  function handleChange({ data: next }: { data: Record<string, unknown> }) {
    setData(next);
    onDataChange(next);
  }

  return (
    <ThemeProvider theme={darkTheme}>
      <JsonForms
        schema={schema}
        uischema={uischema}
        data={data}
        renderers={materialRenderers}
        cells={materialCells}
        readonly={readonly}
        onChange={handleChange}
      />
    </ThemeProvider>
  );
}
