// Drag and drop utilities for album reordering

/**
 * Initialize drag and drop for album cards
 * @param {HTMLElement} container - Container with draggable items
 * @param {Function} onReorder - Callback when items are reordered
 */
export function initDragDrop(container, onReorder) {
  let draggedElement = null;
  let draggedOverElement = null;

  // Get all draggable items
  const items = container.querySelectorAll('[draggable="true"]');

  items.forEach(item => {
    // Drag start
    item.addEventListener('dragstart', (e) => {
      draggedElement = item;
      item.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/html', item.innerHTML);
    });

    // Drag end
    item.addEventListener('dragend', (e) => {
      item.classList.remove('dragging');
      
      // Remove all drag-over classes
      items.forEach(i => i.classList.remove('drag-over'));
      
      draggedElement = null;
      draggedOverElement = null;
    });

    // Drag over
    item.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';

      if (draggedElement && item !== draggedElement) {
        draggedOverElement = item;
        item.classList.add('drag-over');
      }
    });

    // Drag enter
    item.addEventListener('dragenter', (e) => {
      if (draggedElement && item !== draggedElement) {
        item.classList.add('drag-over');
      }
    });

    // Drag leave
    item.addEventListener('dragleave', (e) => {
      item.classList.remove('drag-over');
    });

    // Drop
    item.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();

      if (draggedElement && item !== draggedElement) {
        // Get the parent container
        const parent = item.parentNode;
        
        // Determine drop position
        const rect = item.getBoundingClientRect();
        const midpoint = rect.top + rect.height / 2;
        const insertBefore = e.clientY < midpoint;

        // Reorder in DOM
        if (insertBefore) {
          parent.insertBefore(draggedElement, item);
        } else {
          parent.insertBefore(draggedElement, item.nextSibling);
        }

        // Get new order
        const newOrder = Array.from(parent.querySelectorAll('[draggable="true"]'))
          .map((el, index) => ({
            id: parseInt(el.dataset.albumId),
            display_order: index
          }));

        // Call reorder callback
        if (onReorder) {
          onReorder(newOrder);
        }
      }

      item.classList.remove('drag-over');
    });
  });
}

/**
 * Clean up drag and drop event listeners
 * @param {HTMLElement} container - Container with draggable items
 */
export function cleanupDragDrop(container) {
  const items = container.querySelectorAll('[draggable="true"]');
  items.forEach(item => {
    // Clone and replace to remove all event listeners
    const newItem = item.cloneNode(true);
    item.parentNode.replaceChild(newItem, item);
  });
}

// Made with Bob
