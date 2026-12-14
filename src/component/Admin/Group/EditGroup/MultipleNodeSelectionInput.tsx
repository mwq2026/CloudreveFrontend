import { Box, FormHelperText, ListItemText, type SelectChangeEvent } from "@mui/material";
import { useContext, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { getNodeList } from "../../../../api/api";
import type { Node } from "../../../../api/dashboard";
import { useAppDispatch } from "../../../../redux/hooks";
import { DenseSelect, SquareChip } from "../../../Common/StyledComponents";
import { SquareMenuItem } from "../../../FileManager/ContextMenu/ContextMenu";
import { GroupSettingContext } from "./GroupSettingWrapper";

const MultipleNodeSelectionInput = () => {
  const { t } = useTranslation("dashboard");
  const dispatch = useAppDispatch();
  const { values, setGroup } = useContext(GroupSettingContext);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const selected = values.settings?.allowed_nodes ?? [];
  const nodeMap = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const all: Node[] = [];
        let page = 1;
        const pageSize = 100;
        while (true) {
          const res = await dispatch(
            getNodeList({ page, page_size: pageSize, order_by: "id", order_direction: "asc", conditions: {} }),
          );
          if (!active) return;
          all.push(...res.nodes);
          const total = res.pagination.total_items ?? 0;
          if (all.length >= total) break;
          if (res.nodes.length === 0) throw new Error("Incomplete node list");
          page++;
        }
        if (active) setNodes(all);
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [dispatch]);

  const onChange = (event: SelectChangeEvent<unknown>) => {
    const raw = event.target.value;
    const ids = (Array.isArray(raw) ? raw : String(raw).split(","))
      .map(Number)
      .filter((id) => Number.isInteger(id) && id > 0);
    setGroup((prev) => ({ ...prev, settings: { ...prev.settings, allowed_nodes: ids } }));
  };

  return (
    <>
      <DenseSelect
        multiple
        displayEmpty
        fullWidth
        value={selected}
        onChange={onChange}
        disabled={loading || failed}
        sx={{ minHeight: 39 }}
        MenuProps={{
          PaperProps: { sx: { maxWidth: 230 } },
          MenuListProps: { sx: { "& .MuiMenuItem-root": { whiteSpace: "normal" } } },
        }}
        renderValue={() =>
          selected.length === 0 ? (
            <ListItemText
              primary={<em>{t("group.allNodes")}</em>}
              slotProps={{ primary: { color: "textSecondary", variant: "body2" } }}
            />
          ) : (
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
              {selected.map((id) => (
                <SquareChip key={id} size="small" label={nodeMap.get(id)?.name || `#${id}`} />
              ))}
            </Box>
          )
        }
      >
        {/* Keep removed nodes selectable so administrators can clear stale IDs. */}
        {selected
          .filter((id) => !nodeMap.has(id))
          .map((id) => (
            <SquareMenuItem key={id} value={id}>
              #{id}
            </SquareMenuItem>
          ))}
        {nodes.map((node) => (
          <SquareMenuItem key={node.id} value={node.id}>
            {node.name || `#${node.id}`}
          </SquareMenuItem>
        ))}
      </DenseSelect>
      {failed && <FormHelperText error>{t("application:download.failedToLoad")}</FormHelperText>}
    </>
  );
};

export default MultipleNodeSelectionInput;
