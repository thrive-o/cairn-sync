(() => {
  const KEEP_ALIVE_MS = 300;
  const NATIVE_DRAG_EVENTS = ["dragenter", "dragover", "dragleave", "drop"];
  const ORIGIN = [0, 0];
  const state = {
    active: false,
    names: [],
    target: null,
    point: ORIGIN,
    timer: 0,
    pending: [],
    parts: [],
    name: "",
  };

  for (const type of NATIVE_DRAG_EVENTS) {
    window.addEventListener(
      type,
      (event) => {
        if (state.active && event.isTrusted) event.stopImmediatePropagation();
      },
      true,
    );
  }

  window.__driveBridgeDrop = {
    enter(names, x, y) {
      state.names = names;
      state.target = null;
      state.active = true;
      moveTo(x, y);
      startKeepAlive();
    },
    over: moveTo,
    leave() {
      if (state.target) fireOnTarget("dragleave", ...ORIGIN);
      endDrag();
      state.pending = [];
    },
    begin(name) {
      state.name = name;
      state.parts = [];
    },
    chunk(text) {
      state.parts.push(decode(text));
    },
    end() {
      state.pending.push(new File(state.parts, state.name));
      state.parts = [];
    },
    drop(x, y) {
      endDrag();
      const transfer = new DataTransfer();
      for (const file of state.pending) transfer.items.add(file);
      fire("drop", targetAt(x, y), transfer, x, y);
      state.pending = [];
    },
  };

  function placeholderTransfer() {
    const transfer = new DataTransfer();
    for (const name of state.names) transfer.items.add(new File([], name));
    return transfer;
  }

  function targetAt(x, y) {
    return document.elementFromPoint(x, y) || document.body;
  }

  function fire(type, target, transfer, x, y, related = null) {
    target.dispatchEvent(
      new DragEvent(type, {
        bubbles: true,
        cancelable: true,
        dataTransfer: transfer,
        clientX: x,
        clientY: y,
        relatedTarget: related,
      }),
    );
  }

  function fireOnTarget(type, x, y) {
    fire(type, state.target, placeholderTransfer(), x, y);
  }

  function moveTo(x, y) {
    const target = targetAt(x, y);
    const previous = state.target;
    state.point = [x, y];
    if (target !== previous) {
      state.target = target;
      fire("dragenter", target, placeholderTransfer(), x, y, previous);
      if (previous) fire("dragleave", previous, placeholderTransfer(), x, y, target);
    }
    fireOnTarget("dragover", x, y);
  }

  function startKeepAlive() {
    stopKeepAlive();
    state.timer = setInterval(() => {
      if (state.target) fireOnTarget("dragover", ...state.point);
    }, KEEP_ALIVE_MS);
  }

  function stopKeepAlive() {
    clearInterval(state.timer);
    state.timer = 0;
  }

  function endDrag() {
    state.active = false;
    state.target = null;
    stopKeepAlive();
  }

  function decode(text) {
    return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  }
})();
