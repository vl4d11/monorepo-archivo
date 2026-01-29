import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { AlertDialog } from "../components/AlertDialog";
import { BaseTablaMatrizDownUp } from "../components/BaseTablaMatrizDownUp";
import SpinnerHistoricos from "../components/SpinnerHistoricos";
import Loader from "../components/Loader";
import useLazyFetch from "../hooks/useLazyFetch";
import { useSessionGuard } from "../hooks/useSessionGuard";
import useNumericInput from "../hooks/useNumericInput";

const Lotes = () => {
  useSessionGuard();
  const location = useLocation();
  const minero = location.state?.value;
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const { runFetch } = useLazyFetch();
  const [nroLote, setNroLote] = useState("");
  const [malResult, setMalResult] = useState("")
  const [isEdit, setIsEdit] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [configTable, setConfigTable] = useState({});
  const [historicos, setHistoricos] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState("");
  const [razonSocial, setRazonSocial] = useState("");
  const [nombreMinero, setNombreMinero] = useState("");
  const [filaPendiente, setFilaPendiente] = useState(null);
  const [isWorking, setIsWorking] = useState(false);
  const [listaData, setListaData] = useState([]);
  const [alertState, setAlertState] = useState({
    visible: false,
    message: "",
  });
  const [showConfirm, setShowConfirm] = useState({
    visible: false,
    message: "",
    onConfirm: null,
  });

  const navigate = useNavigate();
  const numericInput = useNumericInput("");
  const litaMinero = minero?.split("~") ?? [];
  const userID = litaMinero[0];
  const minerosID = litaMinero[1];
  const lista = litaMinero.slice(2);

  useEffect(() => {
    setHistoricos(minerosID === "A");
  },[minerosID]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [historicos]);

  const inicializa = ()=>{
    if (lista.length > 0) {
      const [value, label] = lista[0].split("|");
      numericInput.setValue(value);
      setSelectedLabel(label?.toUpperCase());
    }
  }

  useEffect(() => {
    inicializa();
  }, []);

  const handleBuscar = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setMalResult("");
    setIsEdit(false);
    const valor = numericInput.value.trim();
    if(valor === ""){
      setAlertState({
        visible: true,
        message:
          "No se permite dato vacio, por favor ingrese Nro Lote ...",
      });
      setIsLoading(false);
      setNroLote("");
    }else{
      let dataEnvio;
      if(historicos){
        setNroLote(`LT-${valor}`);
        dataEnvio = `${valor}|${minerosID}`;
        numericInput.setValue("");
      }else{
        setNroLote(selectedLabel);
        dataEnvio = valor;
      }

      const formData = new FormData();
      formData.append("data", dataEnvio);
      try {
        const result = await runFetch("/llamada/fetch/lotes", {
          method: "POST",
          body: formData,
        });

        if (typeof result === "string" && !result.toLowerCase().startsWith("error")) {
          const listaRpta = result.split("~");
          const listaTmp = listaRpta.slice(1);
          setListaData(listaTmp);
          if(listaTmp.length === 2){
            setMalResult("El Nro de Lote Ingresado no tiene registros aun...");
          } else {
            const [lote, estado, razonSoc, nomMin] = listaRpta[0].split("|");
            setRazonSocial(razonSoc);
            setNombreMinero(nomMin);
            setIsEdit(true);
            setConfigTable((prev) => ({
              ...prev,
              title: `SEGUIMIENTO DE LOTE : ${lote} --->> Estado Actual: ${estado}`,
              isPaginar: false,
              listaDatos: listaTmp,
              offsetColumnas: 5,
            }));
          }
        } else {
          const mensajes = minerosID === "A"
            ? "lote no existe ..."
            : "lote no pertenece al minero/facturador ...";
          setAlertState({
            visible: true,
            message:
              mensajes,
          });
        }
      } catch (err) {
        console.error("Error tecnico:", err);
      } finally{
        setIsLoading(false);
      }
    }
  };

  const handleDescarga = async (filaCompleta) => {
    try {
      setIsWorking(true);
      const archivoBase = filaCompleta?.[0];
      if (!archivoBase) return;
      const archivo = `${archivoBase}.pdf`;
      const formData = new FormData();
      formData.append("archivo", `L|${archivo}`);
      const blob = await runFetch("/llamada/fetch/descargar", {
        method: "POST",
        body: formData,
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = archivo;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setAlertState({
        visible: true,
        message:
          "No existe AUN archivo con el Nro de Lote en el repositorio...",
      });
      console.log("Error en descarga:", err);
    } finally{
        setIsWorking(false);
    }
  };

  const subirArchivo = async (file, filaPendiente) => {
    try {
      setIsWorking(true);
      const archivoBase = filaPendiente?.[0];
      const codigo = filaPendiente?.[1];
      const dato = `${codigo}|${userID}`;
      if (!archivoBase) return;
      const nombre = `L|${archivoBase}|C`;
      const formData = new FormData();
      formData.append("nombre", nombre);
      formData.append("dato", dato);
      formData.append("archivo", file);

      const usuario = await runFetch("/llamada/fetch/carga", {
        method: "POST",
        body: formData,
      });

      const fechaHoy = new Date().toISOString().slice(0, 10);
      let actualizado = false;

      const listaActualizada = listaData.map((item) => {
        if (actualizado) return item;
        const reg = item.split("|");
        const coincide = reg[1] === codigo;
        if(!coincide) return item;
        reg[8] = usuario;
        reg[9] = fechaHoy;
        actualizado = true;
        return reg.join("|");
      });
      setListaData(listaActualizada);

      setConfigTable((prev) => ({
        ...prev,
        listaDatos: listaActualizada,
      }));

      setAlertState({
        visible: true,
        message: "Archivo cargado correctamente",
      });
    } catch (err) {
      setAlertState({
        visible: true,
        message: "Error al subir archivo",
      });
      console.error("Error upload:", err);
    } finally {
      setIsWorking(false);
    }
  }

  const handleCerrar = () => {
    navigate(-1);
  };

  return (
    <>
      <div className="mb-20 lg:mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center ">
          <span className="text-lg font-bold text-gray-700 whitespace-nowrap">
            {historicos ? "Ingrese Nro de Lote:" : "Seleccione Nro de Lote:"}
          </span>
          {historicos ?(
            <input
              ref={inputRef}
              type="text"
              value={numericInput.value}
              onChange={numericInput.onChange}
              placeholder="Ingrese Nro Lote ..."
              inputMode="numeric"
              pattern="[0-9]*"
              className="
                w-full sm:w-64
                rounded-lg
                border border-gray-300
                px-4 py-3
                text-lg
                focus:outline-none
                focus:ring-2 focus:ring-green-500
                focus:border-green-500
              "
            />
          ):(
            <select
              value={numericInput.value || ""}
              onChange={(e) => {
                const value = e.target.value;
                const label = e.target.selectedOptions[0].text;
                numericInput.setValue(value);
                setSelectedLabel(label);
                setNroLote("")
              }}
              className="
                w-full sm:w-64
                rounded-lg
                border border-gray-300
                px-4 py-3
                text-lg
                bg-white
                focus:outline-none
                focus:ring-2 focus:ring-green-500
                focus:border-green-500
              "
            >
              {lista.map((item) => {
                const [value, label] = item.split("|");
                return(
                  <option key={value} value={value}>
                    {label?.toUpperCase()}
                  </option>
                )
              })}
            </select>
          )}
          <button
            type="button"
            disabled={isLoading}
            className="
              w-full sm:w-auto
              inline-flex items-center justify-center
              rounded-lg
              bg-green-700
              px-6 py-3
              text-white font-semibold
              shadow-md
              hover:bg-green-800
              focus:outline-none
              focus:ring-4 focus:ring-green-300
              transition
              disabled:opacity-50
              disabled:cursor-not-allowed
            "
            onClick={handleBuscar}
          >
            {isLoading ? "Buscando..." : "Buscar"}
          </button>
          <SpinnerHistoricos
            value={historicos}
            onChange={(v) => {
              setHistoricos(v);
              setNroLote("");
              inicializa();
              setIsEdit(false);
              if(v){
                numericInput.setValue("");
              }
            }}
          />
        </div>
        <div className="
            fixed
            bottom-0
            left-0
            w-full
            p-3
            bg-white
            border-t
            border-gray-200
            lg:static
            lg:w-auto
            lg:p-0
            lg:border-0
            lg:bg-transparent
          "
        >
          <button
            type="button"
            className="
              w-full
              lg:w-auto
              rounded-lg
              bg-gray-400
              px-6
              py-3
              text-white
              font-semibold
              shadow-md
              hover:bg-gray-300
              hover:text-gray-800
              focus:outline-none
              focus:ring-4
              focus:ring-gray-300
              transition
            "
            onClick={handleCerrar}
          >
            CERRAR
          </button>
        </div>
      </div>
      {!isEdit && (
        <h2 className="mt-4 text-lg font-semibold text-green-700 mb-4 border-b border-green-300 pb-1">
          SEGUIMIENTO DE LOTE :
          <span className="ml-3">{nroLote}</span>
        </h2>
      )}
      <div className="mb-4 flex-1 min-h-0 overflow-y-auto pr-2">
        {isEdit && (
          <div className="
            border
            border-gray-200
            rounded-lg
            flex
            flex-col
            max-h-[50vh]
            "
          >
            <h2 className="
              bg-white
              z-10
              mb-2
              text-sm
              font-semibold
              uppercase
              flex
              flex-col
              gap-1
              "
            >
              <label className="text-gray-700">
                <span className="text-green-800">Razón Social:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>
                {razonSocial}
              </label>
              <label className="text-gray-700">
                <span className="text-green-800">Nombre Minero:&nbsp;&nbsp;&nbsp;</span>
                {nombreMinero}
              </label>
            </h2>
            <BaseTablaMatrizDownUp
              configTable={configTable}
              handleRadioClick={() => {}}
              handleCheckDelete={() => {}}
              isEditing={false}
              onSelect={() => {}}
              onDownload={(filaCompleta) => {
                const existeArchivo = filaCompleta?.[2];
                if (existeArchivo === "1") {
                  setShowConfirm({
                    visible: true,
                    message: "¿Deseas descargar el archivo?",
                    onConfirm: () => {
                      handleDescarga(filaCompleta);
                    }
                  })
                }else {
                  setAlertState({
                    visible: true,
                    message: "NO existe archivo que Descargar...",
                  });
                }
              }}
              onUpload={(filaCompleta) => {
                const existeArchivo = filaCompleta?.[2];
                const esValidoConfirm = filaCompleta?.[3];
                if (existeArchivo === "1" && esValidoConfirm === "0") {
                  setFilaPendiente(filaCompleta);
                  fileInputRef.current?.click();
                } else {
                  setAlertState({
                    visible: true,
                    message: "NO puede subir archivo...",
                  });
                }
              }}
            />
          </div>
        )}
      </div>
      <input
        type="file"
        ref={fileInputRef}
        hidden
        accept="application/pdf"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) {
            setFilaPendiente(null);
            return;
          }
          subirArchivo(file, filaPendiente);
          e.target.value = null;
          setFilaPendiente(null);
        }}
      />
      {malResult && (
        <p className="text-red-500 text-sm text-center">{malResult}</p>
      )}
      {alertState.visible && (
        <AlertDialog
          message={alertState.message}
          onClose={() => setAlertState({ visible: false, message: "" })}
        />
      )}
      {showConfirm.visible && (
        <ConfirmDialog
          message={showConfirm.message}
          onConfirm={() => {
            showConfirm.onConfirm?.();
            setShowConfirm({ visible: false, message: "", onConfirm: null });
          }}
          onCancel={() =>
            setShowConfirm({ visible: false, message: "", onConfirm: null })
          }
        />
      )}
      {isWorking && <Loader />}
    </>
  );
};

export default Lotes;
