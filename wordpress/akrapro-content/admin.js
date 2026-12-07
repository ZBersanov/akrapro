(function () {
  "use strict";

  function pathToName(path) {
    return path
      .split(".")
      .map(function (part) {
        return "[" + part + "]";
      })
      .join("");
  }

  function assignRep(rep, base) {
    var items = rep.querySelector(":scope > .akr-items");
    if (!items) return;

    Array.prototype.forEach.call(items.children, function (item, index) {
      if (!item.classList.contains("akr-item")) return;

      var path = base + "[" + index + "]";
      item.dataset.path = path;

      Array.prototype.forEach.call(item.querySelectorAll("[data-rel]"), function (el) {
        if (el.closest(".akr-item") !== item) return;
        var rel = el.dataset.rel.split(".");
        el.name =
          path +
          rel
            .map(function (part) {
              return "[" + part + "]";
            })
            .join("");
      });

      Array.prototype.forEach.call(item.querySelectorAll(".akr-rep"), function (child) {
        if (child.closest(".akr-item") !== item) return;
        assignRep(child, path + "[" + child.dataset.name + "]");
      });
    });
  }

  function assignAll() {
    Array.prototype.forEach.call(document.querySelectorAll(".akr-rep"), function (rep) {
      if (rep.closest(".akr-item")) return;
      assignRep(rep, "akrapro" + pathToName(rep.dataset.name));
    });
  }

  function updatePreview(input) {
    var field = input.closest(".akr-field");
    if (!field) return;
    var img = field.querySelector(".akr-preview");
    if (!img) return;
    if (input.value) {
      img.src = input.value;
      img.style.display = "";
    } else {
      img.removeAttribute("src");
      img.style.display = "none";
    }
  }

  document.addEventListener("click", function (event) {
    var add = event.target.closest(".akr-add");
    if (add) {
      event.preventDefault();
      var rep = add.closest(".akr-rep");
      var template = rep ? rep.querySelector(":scope > template.akr-tpl") : null;
      var list = rep ? rep.querySelector(":scope > .akr-items") : null;
      if (!template || !list) return;
      list.appendChild(template.content.firstElementChild.cloneNode(true));
      assignAll();
      return;
    }

    var remove = event.target.closest(".akr-remove");
    if (remove) {
      event.preventDefault();
      var item = remove.closest(".akr-item");
      if (item) {
        item.remove();
        assignAll();
      }
      return;
    }

    var media = event.target.closest(".akr-media");
    if (media) {
      event.preventDefault();
      if (!window.wp || !wp.media) return;

      var field = media.closest(".akr-field");
      if (!field) return;
      var input = field.querySelector('[data-rel="' + media.dataset.rel + '"]');
      var idInput = media.dataset.idRel
        ? field.querySelector('[data-rel="' + media.dataset.idRel + '"]')
        : null;

      var frame = wp.media({
        title: "Выберите изображение",
        button: { text: "Использовать" },
        multiple: false,
      });

      frame.on("select", function () {
        var attachment = frame.state().get("selection").first().toJSON();
        var url = attachment.url;
        if (input) {
          input.value = url;
          updatePreview(input);
        }
        if (idInput) idInput.value = attachment.id;
      });

      frame.open();
    }
  });

  document.addEventListener("input", function (event) {
    if (!event.target.matches(".akr-url")) return;

    // A manually pasted URL may point to another image: reset the attachment ID
    // so the server resolves the URL again instead of using the old file.
    var idRel = event.target.dataset.idRel;
    if (idRel) {
      var field = event.target.closest(".akr-field");
      var idInput = field ? field.querySelector('[data-rel="' + idRel + '"]') : null;
      if (idInput) idInput.value = "";
    }
  });

  document.addEventListener("change", function (event) {
    if (event.target.matches(".akr-url")) updatePreview(event.target);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", assignAll);
  } else {
    assignAll();
  }
})();
