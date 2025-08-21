"use client";

import { useRef, useState } from "react";
import { useDrag, useDrop } from "react-dnd";
import { Loader2 } from "lucide-react";
import StageColumn from "./StageColumn";

const STAGE_ITEM_TYPE = "STAGE";

export default function DraggableStageColumn({
  stage,
  index,
  deals,
  onDealMove,
  onDealUpdate,
  onDealDelete,
  onAddDeal,
  people,
  onPersonClick,
  onStageReorder,
  totalStages,
  setColumnRef,
}) {
  const [isReordering, setIsReordering] = useState(false);
  const ref = useRef(null);

  const [{ isDragging }, drag] = useDrag({
    type: STAGE_ITEM_TYPE,
    item: { id: stage.id, index, sourceOrder: stage.order },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const [{ isOver, canDrop }, drop] = useDrop({
    accept: STAGE_ITEM_TYPE,
    hover: (item, monitor) => {
      if (!ref.current) {
        return;
      }
      const dragIndex = item.index;
      const hoverIndex = index;

      // Don't replace items with themselves
      if (dragIndex === hoverIndex) {
        return;
      }

      // Determine rectangle on screen
      const hoverBoundingRect = ref.current?.getBoundingClientRect();

      // Get vertical middle
      const hoverMiddleY =
        (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;

      // Determine mouse position
      const clientOffset = monitor.getClientOffset();

      // Get pixels to the top
      const hoverClientY = clientOffset.y - hoverBoundingRect.top;

      // Only perform the move when the mouse has crossed half of the items height
      // When dragging downwards, only move when the cursor is below 50%
      // When dragging upwards, only move when the cursor is above 50%

      // Dragging downwards
      if (dragIndex < hoverIndex && hoverClientY < hoverMiddleY) {
        return;
      }

      // Dragging upwards
      if (dragIndex > hoverIndex && hoverClientY > hoverMiddleY) {
        return;
      }

      // Time to actually perform the action
      if (!isReordering) {
        setIsReordering(true);
        onStageReorder(dragIndex, hoverIndex).finally(() => {
          setIsReordering(false);
        });
      }

      // Note: we're mutating the monitor item here!
      // Generally it's better to avoid mutations,
      // but it's good here for the sake of performance
      // to avoid expensive index searches.
      item.index = hoverIndex;
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
      canDrop: monitor.canDrop(),
    }),
  });

  const opacity = isDragging ? 0.5 : isReordering ? 0.7 : 1;
  const isDropTarget = isOver && canDrop;

  drag(drop(ref));

  return (
    <div
      ref={ref}
      style={{ opacity }}
      className={`relative transition-all duration-200 ${
        isDragging ? "z-50" : ""
      } ${isReordering ? "pointer-events-none" : ""}`}
    >
      {/* Stage Column with integrated drag handle */}
      <StageColumn
        stage={stage}
        deals={deals}
        onDealMove={onDealMove}
        onDealUpdate={onDealUpdate}
        onDealDelete={onDealDelete}
        onAddDeal={onAddDeal}
        people={people}
        onPersonClick={onPersonClick}
        isDragging={isDragging}
        isReordering={isReordering}
        setColumnRef={setColumnRef}
      />

      {/* Drop indicator - Clean emerald design */}
      {isDropTarget && (
        <div className="absolute inset-0 border-2 border-emerald-400 rounded-lg bg-emerald-50/40 pointer-events-none" />
      )}

      {/* Loading indicator */}
      {isReordering && (
        <div className="absolute top-2 right-2 z-20">
          <div className="w-6 h-6 bg-emerald-100 border border-emerald-400 rounded-full flex items-center justify-center">
            <Loader2 className="w-3 h-3 text-emerald-600 animate-spin" />
          </div>
        </div>
      )}
    </div>
  );
}
