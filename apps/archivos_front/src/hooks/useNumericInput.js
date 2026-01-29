import { useState, useCallback } from "react";

const useNumericInput = (initialValue = "") => {
  const [value, setValue] = useState(initialValue);

  const onChange = useCallback((e) => {
    const next = e.target.value;

    // Permite vacío o solo números
    if (/^\d*$/.test(next)) {
      setValue(next);
    }
  }, []);

  return {
    value,
    onChange,
    setValue,
  };
};

export default useNumericInput;
