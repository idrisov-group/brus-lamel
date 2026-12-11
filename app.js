(function () {
  var heightInput = document.getElementById("height");
  var countInput = document.getElementById("count");
  var beam = document.getElementById("beam");
  var roles = { wall: "Стена", beam: "Балка", rafter: "Стропило" };
  var shown = 0;
  var live = false;

  function role() {
    var picked = document.querySelector("input[name=role]:checked");
    return picked ? picked.value : "wall";
  }

  function paintBeam(count) {
    beam.textContent = "";
    var height = Number(heightInput.value);
    var slice = height / count;
    for (var i = 0; i < count; i += 1) {
      var row = document.createElement("div");
      row.className = "lamella";
      row.style.height = Math.max(8, slice / 2.2) + "px";
      beam.appendChild(row);
    }
  }

  function tween(target) {
    var node = document.getElementById("readout-value");
    var start = shown;
    var t0 = performance.now();
    function frame(now) {
      var k = Math.min(1, (now - t0) / 280);
      shown = start + (target - start) * k;
      node.textContent = "×" + shown.toFixed(2);
      if (k < 1) requestAnimationFrame(frame);
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown = target;
      node.textContent = "×" + target.toFixed(2);
      return;
    }
    requestAnimationFrame(frame);
  }

  function render() {
    var height = Number(heightInput.value);
    var count = Number(countInput.value);
    var kind = role();
    document.getElementById("height-out").value = String(height);
    document.getElementById("count-out").value = String(count);
    var lamella = height / count;
    document.getElementById("beam-caption").textContent =
      roles[kind] + ", высота " + height + " мм, " + count + " ламелей, ламель " + lamella.toFixed(1) + " мм";
    document.getElementById("ticket-id").textContent = "Пакет " + kind.slice(0, 1).toUpperCase() + "-" + height;
    paintBeam(count);

    var ratio = Math.pow(height / 140, 3);
    var label = document.getElementById("readout-label");
    var bar = document.getElementById("bar");
    if (kind === "wall") {
      label.textContent = "Толщина пакета, мм. Для стены жёсткость на изгиб не считается.";
      document.getElementById("readout-value").textContent = String(height);
      shown = height;
      bar.style.width = Math.min(100, (height / 320) * 100) + "%";
    } else {
      label.textContent = "Учебная жёсткость на изгиб к сечению высотой 140 мм при той же ширине";
      if (!live || shown > 30) {
        shown = ratio;
        document.getElementById("readout-value").textContent = "×" + ratio.toFixed(2);
      } else {
        tween(ratio);
      }
      bar.style.width = Math.min(100, (ratio / Math.pow(320 / 140, 3)) * 100) + "%";
    }
    var hint = document.getElementById("hint");
    if (lamella < 20 || lamella > 45) {
      hint.textContent = "Толщина одной ламели " + lamella.toFixed(1) + " мм. В открытых описаниях технологии чаще встречается коридор около 20–45 мм. Это подсказка стола, не отбраковка.";
    } else {
      hint.textContent = "Толщина одной ламели " + lamella.toFixed(1) + " мм, внутри коридора 20–45 мм, который страница использует как ориентир.";
    }
  }

  document.getElementById("controls").addEventListener("input", render);
  render();

  var params = new URLSearchParams(location.search);
  if (params.get("h")) heightInput.value = params.get("h");
  if (params.get("n")) countInput.value = params.get("n");
  if (params.get("role") && ["wall", "beam", "rafter"].indexOf(params.get("role")) !== -1) {
    var radio = document.querySelector("input[name=role][value='" + params.get("role") + "']");
    if (radio) radio.checked = true;
  }
  render();
  live = true;

  document.querySelectorAll("[data-step]").forEach(function (button) {
    button.addEventListener("click", function () {
      document.querySelectorAll("[data-step]").forEach(function (other) {
        other.setAttribute("aria-pressed", other === button ? "true" : "false");
      });
      var saw = document.getElementById("saw");
      saw.parentElement.classList.remove("run");
      void saw.offsetWidth;
      saw.parentElement.classList.add("run");
    });
  });

  document.querySelectorAll(".sheet article button").forEach(function (button) {
    button.addEventListener("click", function () {
      var fold = document.getElementById(button.getAttribute("aria-controls"));
      var open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", open ? "false" : "true");
      fold.classList.toggle("open", !open);
    });
  });

  document.getElementById("letter").addEventListener("submit", function (event) {
    event.preventDefault();
    var data = new FormData(event.currentTarget);
    var height = Number(heightInput.value);
    var count = Number(countInput.value);
    var text = [
      "Пакет со стола «Ламель».",
      "Имя: " + data.get("name"),
      "Назначение: " + roles[role()],
      "Высота сечения: " + height + " мм",
      "Ширина в модели: 140 мм",
      "Ламелей: " + count,
      "Толщина ламели: " + (height / count).toFixed(1) + " мм",
      "Пролёт, если указан: " + (data.get("span") || "нет"),
      "Учебная модель. Для стройки нужен расчёт конструктора."
    ].join("\n");
    var status = document.getElementById("letter-status");
    var fallback = document.getElementById("letter-fallback");
    function showFallback() {
      fallback.hidden = false;
      fallback.value = text;
      fallback.focus();
      fallback.select();
      status.textContent = "Буфер недоступен. Текст пакета в поле ниже.";
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        status.textContent = "Пакет скопирован.";
      }).catch(showFallback);
    } else showFallback();
  });
})();
