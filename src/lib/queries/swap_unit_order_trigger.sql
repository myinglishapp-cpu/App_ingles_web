-- ==============================================================================
-- Trigger para intercambiar el orden (order_index) de unidades al actualizar
-- Evita el error: duplicate key value violates unique constraint "unique_order_per_course"
-- ==============================================================================

-- 1. Modificar restricción única de order_index por curso en la tabla unit
-- Hace que sea DEFERRABLE para permitir el intercambio en una sola transacción sin colisiones
ALTER TABLE public.unit 
DROP CONSTRAINT IF EXISTS unique_order_per_course;

ALTER TABLE public.unit 
ADD CONSTRAINT unique_order_per_course UNIQUE (id_course, order_index) 
DEFERRABLE INITIALLY DEFERRED;

-- 2. Función del trigger para intercambio y ajuste automático de orden
CREATE OR REPLACE FUNCTION swap_unit_order_trigger()
RETURNS TRIGGER AS $$
DECLARE
  v_max_order INTEGER;
  v_target_unit_id UUID;
BEGIN
  -- Evitar recursión infinita cuando el trigger actualice la otra unidad del intercambio
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  -- Si el orden no ha cambiado o si cambia el curso, no realizar intercambio
  IF OLD.order_index IS NOT DISTINCT FROM NEW.order_index THEN
    RETURN NEW;
  END IF;

  IF OLD.id_course IS DISTINCT FROM NEW.id_course THEN
    RETURN NEW;
  END IF;

  -- Asegurar que el nuevo orden sea como mínimo 1
  IF NEW.order_index < 1 THEN
    NEW.order_index := 1;
  END IF;

  -- Obtener el número de orden máximo existente actualmente en este curso
  SELECT COALESCE(MAX(order_index), 1)
  INTO v_max_order
  FROM public.unit
  WHERE id_course = NEW.id_course;

  -- Si el orden deseado es mayor que los órdenes existentes, se ajusta al máximo existente
  IF NEW.order_index > v_max_order THEN
    NEW.order_index := v_max_order;
  END IF;

  -- Si tras el ajuste el orden resulta ser igual al que ya tenía, no hay nada que intercambiar
  IF NEW.order_index = OLD.order_index THEN
    RETURN NEW;
  END IF;

  -- Buscar la unidad que actualmente ocupa la posición solicitada en el mismo curso
  SELECT id
  INTO v_target_unit_id
  FROM public.unit
  WHERE id_course = NEW.id_course
    AND order_index = NEW.order_index
    AND id <> NEW.id
  LIMIT 1;

  -- Si existe una unidad en esa posición, intercambiar: se le asigna el orden anterior (OLD.order_index)
  IF v_target_unit_id IS NOT NULL THEN
    UPDATE public.unit
    SET order_index = OLD.order_index,
        updated_at = NOW()
    WHERE id = v_target_unit_id;
  END IF;

  -- La unidad actual toma el nuevo order_index (NEW.order_index)
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. Crear el trigger BEFORE UPDATE en la tabla unit
DROP TRIGGER IF EXISTS trg_swap_unit_order ON public.unit;

CREATE TRIGGER trg_swap_unit_order
BEFORE UPDATE OF order_index ON public.unit
FOR EACH ROW
EXECUTE FUNCTION swap_unit_order_trigger();
