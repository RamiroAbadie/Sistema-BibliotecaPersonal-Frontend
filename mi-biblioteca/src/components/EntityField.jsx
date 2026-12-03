import { useMemo } from "react";
import {
  Autocomplete, Box, Button, Chip, FormControl, FormControlLabel, FormHelperText, FormLabel,
  Paper, Radio, RadioGroup, Stack, TextField, Typography, createFilterOptions,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { ENTITIES, created, existing, fromTypedText, paisDesdeNombre, resolveItem } from "../domain/bookForm";
import { normalize } from "../domain/text";

/**
 * Autores / editoriales / géneros. Se elige del catálogo o se escribe uno nuevo.
 * Lo nuevo no se guarda hasta que se guarda el libro (en la misma operación),
 * así cancelar o fallar no deja registros sueltos.
 */
export default function EntityField({ entity, id, items, onChange, catalog, paises, errors = {}, disabled }) {
  const cfg = ENTITIES[entity];
  const options = useMemo(() => catalog.map((c) => existing(entity, c)), [catalog, entity]);
  const pendientes = items.filter((i) => i.kind === "resolver");
  const elegidos = items.filter((i) => i.kind !== "resolver");
  const listError = errors[entity];
  const helperId = `${id}-helper`;

  const replace = (key, next) => onChange(items.map((i) => (i.key === key ? next : i)));
  const remove = (key) => onChange(items.filter((i) => i.key !== key));

  const handleChange = (_, value) => {
    const next = [];
    for (const v of value) {
      const item = typeof v === "string" ? fromTypedText(entity, v, catalog)
        : v.kind === "crear" ? created(v.nombre)
        : v;
      if (!item.nombre?.trim()) continue;
      const dup = next.some((x) => x.key === item.key || (x.kind === "nuevo" && item.kind === "nuevo" && normalize(x.nombre) === normalize(item.nombre)));
      if (!dup) next.push(item);
    }
    onChange([...pendientes, ...next]);
  };

  return (
    <Stack spacing={1.5}>
      {pendientes.map((item) => (
        <ResolveCard
          key={item.key}
          entity={entity}
          item={item}
          error={errors[`${entity}[${items.indexOf(item)}]`]}
          onResolve={(candidatoId) => replace(item.key, resolveItem(entity, item, candidatoId, catalog))}
          onRemove={() => remove(item.key)}
        />
      ))}

      <Autocomplete
        multiple
        freeSolo
        id={id}
        disabled={disabled}
        options={options}
        value={elegidos}
        onChange={handleChange}
        filterSelectedOptions
        isOptionEqualToValue={(o, v) => o.key === v.key}
        getOptionLabel={(o) => (typeof o === "string" ? o : o.nombre)}
        getOptionKey={(o) => (typeof o === "string" ? o : o.key)}
        filterOptions={(opts, state) => {
          const filtered = filter(opts, state).slice(0, 50);
          const texto = state.inputValue.trim();
          if (texto && !opts.some((o) => normalize(o.nombre) === normalize(texto))) {
            filtered.push({ kind: "crear", key: "crear", nombre: texto });
          }
          return filtered;
        }}
        renderOption={({ key, ...props }, o) => (
          <li key={key} {...props}>
            {o.kind === "crear" ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: "primary.main", fontWeight: 700 }}>
                <AddIcon fontSize="small" aria-hidden /> Agregar «{o.nombre}» como {cfg.singular} nuevo
              </Box>
            ) : (
              <Box>
                <Typography>{o.nombre}</Typography>
                {o.detalle && <Typography variant="caption" color="text.secondary">{o.detalle}</Typography>}
              </Box>
            )}
          </li>
        )}
        renderValue={(value, getItemProps) =>
          value.map((o, index) => {
            const { key, ...itemProps } = getItemProps({ index });
            const esNuevo = o.kind === "nuevo";
            const incompleto = esNuevo && Object.keys(errors).some((k) => k.startsWith(`${entity}[${items.indexOf(o)}].`));
            return (
              <Chip
                key={key}
                {...itemProps}
                icon={esNuevo ? <AddCircleOutlineIcon /> : undefined}
                label={esNuevo ? `${o.nombre} (nuevo)` : o.nombre}
                color={incompleto ? "warning" : esNuevo ? "primary" : "default"}
                variant={esNuevo ? "outlined" : "filled"}
              />
            );
          })
        }
        renderInput={(params) => (
          <TextField
            {...params}
            label={cfg.label}
            placeholder={elegidos.length ? "" : "Buscá o escribí uno nuevo"}
            error={Boolean(listError)}
            helperText={listError ?? (entity === "generos" ? "Podés elegir varios." : "Si no está en la lista, escribilo y elegí «Agregar».")}
            slotProps={{ ...params.slotProps, formHelperText: { id: helperId } }}
          />
        )}
      />

      {cfg.needsPais &&
        items.map((item, i) =>
          item.kind === "nuevo" ? (
            <NewEntityDetails
              key={item.key}
              entity={entity}
              item={item}
              index={i}
              paises={paises}
              errors={errors}
              disabled={disabled}
              onChange={(next) => replace(item.key, next)}
              onRemove={() => remove(item.key)}
            />
          ) : null,
        )}
    </Stack>
  );
}

const filter = createFilterOptions({ stringify: (o) => normalize(o.nombre) });

// ── Datos de un autor / editorial nuevo ──────────────────────────────────────

function NewEntityDetails({ entity, item, index, paises, errors, disabled, onChange, onRemove }) {
  const cfg = ENTITIES[entity];
  const base = `${entity}[${index}]`;
  const errNombre = errors[`${base}.${cfg.nameKey}`];
  const errSexo = errors[`${base}.sexo`];
  const errPais = errors[`${base}.pais`];
  const idBase = `${entity}-${item.key}`;

  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, borderColor: errSexo || errPais || errNombre ? "warning.main" : "divider", bgcolor: "background.default" }}>
      <Stack spacing={2}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
          <Typography fontWeight={700}>
            {entity === "autores" ? "Autor nuevo" : "Editorial nueva"}: completá sus datos
          </Typography>
          <Button size="small" onClick={onRemove} disabled={disabled} sx={{ mt: -0.75 }}>Quitar</Button>
        </Box>
        {item.completadoIa && (
          <Typography variant="body2" color="text.secondary" sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: -1 }}>
            <AutoAwesomeOutlinedIcon fontSize="small" aria-hidden />
            {entity === "autores" ? "Sexo y país" : "País"} buscados en internet: revisalos.
          </Typography>
        )}
        <TextField
          id={`${idBase}-nombre`}
          label="Nombre"
          value={item.nombre}
          disabled={disabled}
          onChange={(e) => onChange({ ...item, nombre: e.target.value })}
          error={Boolean(errNombre)}
          helperText={errNombre}
        />
        {cfg.needsSexo && (
          <FormControl error={Boolean(errSexo)} id={`${idBase}-sexo`}>
            <FormLabel sx={{ color: "text.primary", fontWeight: 600 }}>Sexo</FormLabel>
            <RadioGroup row value={item.sexo} onChange={(e) => onChange({ ...item, sexo: e.target.value })}>
              <FormControlLabel value="F" control={<Radio />} label="Femenino" disabled={disabled} />
              <FormControlLabel value="M" control={<Radio />} label="Masculino" disabled={disabled} />
            </RadioGroup>
            {errSexo && <FormHelperText>{errSexo}</FormHelperText>}
          </FormControl>
        )}
        <Autocomplete
          freeSolo
          id={`${idBase}-pais`}
          disabled={disabled}
          options={paises}
          value={item.pais}
          getOptionLabel={(o) => (typeof o === "string" ? o : o.nombre)}
          isOptionEqualToValue={(o, v) => (o.idPais != null && o.idPais === v.idPais) || normalize(o.nombre) === normalize(v.nombre)}
          filterOptions={paisFilter}
          onChange={(_, v) => onChange({ ...item, pais: paisDesdeNombre(v, paises) })}
          onInputChange={(_, text, reason) => {
            if (reason === "input") onChange({ ...item, pais: text.trim() ? paisDesdeNombre(text, paises) : null });
          }}
          renderInput={(params) => (
            <TextField {...params} label="País" error={Boolean(errPais)} helperText={errPais ?? "Si no está, escribilo y se agrega."} />
          )}
        />
      </Stack>
    </Paper>
  );
}

const paisFilter = createFilterOptions({ stringify: (o) => normalize(o.nombre), limit: 30 });

// ── Coincidencia ambigua de la foto ──────────────────────────────────────────

function ResolveCard({ entity, item, error, onResolve, onRemove }) {
  const cfg = ENTITIES[entity];
  const labelId = `resolver-${item.key}`;
  return (
    <Paper
      variant="outlined"
      id={labelId + "-card"}
      tabIndex={-1}
      sx={{ p: 2, borderRadius: 2, borderColor: error ? "warning.main" : "primary.light", bgcolor: "background.default" }}
    >
      <Box sx={{ display: "flex", gap: 1, mb: 1 }}>
        <HelpOutlineIcon color="primary" aria-hidden />
        <Typography id={labelId} fontWeight={700}>
          En la foto dice «{item.detectado}». ¿Cuál es?
        </Typography>
      </Box>
      <RadioGroup aria-labelledby={labelId} value="" onChange={(e) => onResolve(e.target.value === "nuevo" ? null : Number(e.target.value))}>
        {item.candidatos.map((c) => (
          <FormControlLabel
            key={c.id}
            value={String(c.id)}
            control={<Radio />}
            label={<span>{c.nombre}{c.detalle && <Typography component="span" color="text.secondary"> · {c.detalle}</Typography>}</span>}
          />
        ))}
        <FormControlLabel value="nuevo" control={<Radio />} label={`Ninguno: es ${cfg.singular === "editorial" ? "una editorial nueva" : `un ${cfg.singular} nuevo`}`} />
      </RadioGroup>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 0.5 }}>
        {error ? <FormHelperText error sx={{ m: 0 }}>{error}</FormHelperText> : <span />}
        <Button size="small" onClick={onRemove}>Quitar</Button>
      </Box>
    </Paper>
  );
}
