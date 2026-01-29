const SpinnerHistoricos = ({ value = false, onChange }) => {
  return (
    <label className="flex items-center gap-3 cursor-pointer select-none">
      {/* Texto */}
      <span className="text-sm font-semibold text-green-700">
        HISTÓRICOS
      </span>

      {/* Switch */}
      <div className="relative">
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange?.(e.target.checked)}
          className="sr-only"
        />

        <div
          className={`w-10 h-5 rounded-full transition-colors duration-200 ${
            value ? "bg-green-600" : "bg-gray-300"
          }`}
        />

        <div
          className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${
            value ? "translate-x-5" : ""
          }`}
        />
      </div>
    </label>
  );
};

export default SpinnerHistoricos;
