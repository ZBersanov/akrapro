(function () {
  "use strict";

  var COLLAPSE_KEY = "akrapro-admin-collapsed-sections";
  var form = document.getElementById("akrapro-content-form");
  var search = document.getElementById("akr-search");
  var noResults = document.querySelector(".akr-no-results");
  var searchTimer = null;
  var dirty = false;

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
    updateAllPreviews();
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

  function updateItemPreview(item) {
    if (!item) return;
    var preview = item.querySelector(":scope > .akr-item-head .akr-item-preview");
    if (!preview) return;

    var inputs = item.querySelectorAll(
      ':scope > .akr-item-body > .akr-field input[type="text"], ' +
        ':scope > .akr-item-body > .akr-field input[type="number"], ' +
        ":scope > .akr-item-body > .akr-field textarea"
    );
    var preferred = null;

    Array.prototype.forEach.call(inputs, function (input) {
      var rel = input.dataset.rel || "";
      if (!preferred && /(^|\.)(title|name|label|alt)$/.test(rel)) preferred = input;
    });

    if (!preferred) preferred = inputs[0] || null;
    var value = preferred ? String(preferred.value || "").trim() : "";

    var priceInput = item.querySelector(
      ':scope > .akr-item-body > .akr-field input[data-rel="price"]'
    );
    var price = priceInput ? String(priceInput.value || "").trim() : "";

    if (!value) {
      preview.textContent = "";
      return;
    }

    preview.textContent = "— " + value.slice(0, 48) + (price ? " · " + price : "");
  }

  function updateAllPreviews() {
    Array.prototype.forEach.call(document.querySelectorAll(".akr-item"), updateItemPreview);
  }

  function setItemCollapsed(item, collapsed) {
    if (!item) return;
    item.classList.toggle("is-collapsed", collapsed);
    var button = item.querySelector(":scope > .akr-item-head .akr-item-toggle");
    if (button) button.setAttribute("aria-expanded", String(!collapsed));
  }

  function setAllItemsCollapsed(collapsed) {
    Array.prototype.forEach.call(document.querySelectorAll(".akr-item"), function (item) {
      setItemCollapsed(item, collapsed);
    });
  }

  function getSections() {
    return Array.prototype.slice.call(
      document.querySelectorAll(".akr-section[data-akr-section]")
    );
  }

  function persistSections() {
    var collapsed = getSections()
      .filter(function (section) {
        return section.classList.contains("is-collapsed");
      })
      .map(function (section) {
        return section.dataset.akrSection;
      });

    try {
      window.localStorage.setItem(COLLAPSE_KEY, JSON.stringify(collapsed));
    } catch (error) {
      // localStorage may be disabled; collapsing still works in memory.
    }
  }

  function setSectionCollapsed(section, collapsed, persist) {
    if (!section) return;
    section.classList.toggle("is-collapsed", collapsed);
    var button = section.querySelector(".akr-collapse");
    if (button) {
      button.setAttribute("aria-expanded", String(!collapsed));
      button.textContent = collapsed ? "Развернуть" : "Свернуть";
    }
    if (persist !== false) persistSections();
  }

  function initSections() {
    var stored = null;
    var collapsed = [];

    try {
      stored = window.localStorage.getItem(COLLAPSE_KEY);
    } catch (error) {
      stored = null;
    }

    if (stored) {
      try {
        var parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) collapsed = parsed;
      } catch (error) {
        collapsed = [];
      }
    }

    getSections().forEach(function (section, index) {
      var isCollapsed = stored ? collapsed.indexOf(section.dataset.akrSection) !== -1 : index > 0;
      setSectionCollapsed(section, isCollapsed, false);
    });

    persistSections();
  }

  function setDirty(value) {
    dirty = value;
    document.body.classList.toggle("akr-dirty", value);
    var label = document.querySelector(".akr-dirty-label");
    if (label) {
      label.textContent = value ? "Есть несохранённые изменения" : "Все изменения сохранены";
    }
  }

  function scrollToSection(id) {
    var section = document.getElementById("akrapro-section-" + id);
    if (!section) return;
    setSectionCollapsed(section, false);
    section.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function applySearch() {
    if (!search) return;

    var needle = search.value.trim().toLowerCase();
    var visible = 0;

    getSections().forEach(function (section) {
      var match =
        !needle ||
        (section.dataset.akrTitle || "").toLowerCase().indexOf(needle) !== -1;

      Array.prototype.forEach.call(section.querySelectorAll(".akr-field"), function (field) {
        var haystack = (field.textContent || "").toLowerCase();

        Array.prototype.forEach.call(
          field.querySelectorAll("input, textarea, select"),
          function (input) {
            if (input.type === "hidden" || input.type === "checkbox") return;
            haystack += " " + String(input.value || "").toLowerCase();
          }
        );

        var hit = !!needle && haystack.indexOf(needle) !== -1;
        field.classList.toggle("akr-hit", hit);
        if (hit) match = true;
      });

      section.classList.toggle("is-filtered", !!needle && !match);
      if (match) visible++;

      if (needle && match) {
        section.classList.remove("is-collapsed");
        var button = section.querySelector(".akr-collapse");
        if (button) {
          button.setAttribute("aria-expanded", "true");
          button.textContent = "Свернуть";
        }

        Array.prototype.forEach.call(section.querySelectorAll(".akr-item"), function (item) {
          if (item.querySelector(".akr-hit")) setItemCollapsed(item, false);
        });
      }
    });

    if (noResults) noResults.classList.toggle("is-visible", !!needle && visible === 0);
  }

  function updateActiveLink() {
    var links = Array.prototype.slice.call(
      document.querySelectorAll('.akr-sidebar a[href^="#akrapro-section-"]')
    );
    var marker = window.scrollY + 180;
    var current = null;

    getSections().forEach(function (section) {
      if (section.getBoundingClientRect().top + window.scrollY <= marker) current = section;
    });

    links.forEach(function (link) {
      link.classList.toggle(
        "is-active",
        !!current && link.getAttribute("href") === "#" + current.id
      );
    });
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var add = target.closest(".akr-add");
    if (add) {
      event.preventDefault();
      var rep = add.closest(".akr-rep");
      var template = rep ? rep.querySelector(":scope > template.akr-tpl") : null;
      var list = rep ? rep.querySelector(":scope > .akr-items") : null;
      if (!template || !list) return;

      var clone = template.content.firstElementChild.cloneNode(true);
      list.appendChild(clone);
      assignAll();
      setItemCollapsed(clone, false);
      setDirty(true);

      var firstInput = clone.querySelector(
        '.akr-item-body input[type="text"], .akr-item-body textarea'
      );
      if (firstInput) firstInput.focus();
      return;
    }

    var remove = target.closest(".akr-remove");
    if (remove) {
      event.preventDefault();
      var item = remove.closest(".akr-item");
      if (!item) return;
      if (!window.confirm("Удалить этот элемент? Изменение применится после сохранения.")) {
        return;
      }
      item.remove();
      assignAll();
      setDirty(true);
      return;
    }

    var media = target.closest(".akr-media");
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
        if (input) {
          input.value = attachment.url;
          updatePreview(input);
        }
        if (idInput) idInput.value = attachment.id;
        var parentItem = media.closest(".akr-item");
        if (parentItem) updateItemPreview(parentItem);
        setDirty(true);
      });

      frame.open();
      return;
    }

    var itemToggle = target.closest(".akr-item-toggle");
    if (itemToggle) {
      event.preventDefault();
      var toggleItem = itemToggle.closest(".akr-item");
      setItemCollapsed(toggleItem, !toggleItem.classList.contains("is-collapsed"));
      return;
    }

    var sectionToggle = target.closest(".akr-collapse");
    if (sectionToggle) {
      event.preventDefault();
      var section = sectionToggle.closest(".akr-section");
      setSectionCollapsed(section, !section.classList.contains("is-collapsed"));
      return;
    }

    var up = target.closest(".akr-up");
    if (up) {
      event.preventDefault();
      var upItem = up.closest(".akr-item");
      var previous = upItem ? upItem.previousElementSibling : null;
      if (upItem && previous && previous.classList.contains("akr-item")) {
        upItem.parentNode.insertBefore(upItem, previous);
        assignAll();
        setDirty(true);
      }
      return;
    }

    var down = target.closest(".akr-down");
    if (down) {
      event.preventDefault();
      var downItem = down.closest(".akr-item");
      var next = downItem ? downItem.nextElementSibling : null;
      if (downItem && next && next.classList.contains("akr-item")) {
        downItem.parentNode.insertBefore(next, downItem);
        assignAll();
        setDirty(true);
      }
      return;
    }

    var duplicate = target.closest(".akr-duplicate");
    if (duplicate) {
      event.preventDefault();
      var source = duplicate.closest(".akr-item");
      if (!source) return;
      var copy = source.cloneNode(true);
      copy.classList.remove("is-collapsed");

      Array.prototype.forEach.call(copy.querySelectorAll('[data-rel="id"]'), function (input) {
        // Keep nested gallery attachment IDs; clear the item's own slug/id.
        if (!input.closest(".akr-rep")) input.value = "";
      });

      var title = copy.querySelector('input[data-rel="title"], input[data-rel="name"]');
      if (title && title.value.trim() !== "") {
        title.value = title.value.trim() + " (копия)";
      }

      source.parentNode.insertBefore(copy, source.nextSibling);
      assignAll();
      setItemCollapsed(copy, false);
      setDirty(true);

      var first = copy.querySelector('.akr-item-body input[type="text"], .akr-item-body textarea');
      if (first) first.focus();
      return;
    }

    var sidebarLink = target.closest('.akr-sidebar a[href^="#akrapro-section-"]');
    if (sidebarLink) {
      event.preventDefault();
      scrollToSection(sidebarLink.getAttribute("href").replace("#akrapro-section-", ""));
      return;
    }

    var goto = target.closest("[data-akr-goto]");
    if (goto) {
      event.preventDefault();
      if (search && search.value) {
        search.value = "";
        applySearch();
      }
      scrollToSection(goto.dataset.akrGoto);
      return;
    }

    if (target.closest("[data-akr-expand-all]")) {
      event.preventDefault();
      getSections().forEach(function (section) {
        setSectionCollapsed(section, false, false);
      });
      setAllItemsCollapsed(false);
      persistSections();
      return;
    }

    if (target.closest("[data-akr-collapse-all]")) {
      event.preventDefault();
      getSections().forEach(function (section) {
        setSectionCollapsed(section, true, false);
      });
      setAllItemsCollapsed(true);
      persistSections();
      return;
    }

    var ignoreDirty = target.closest("[data-akr-ignore-dirty]");
    if (ignoreDirty && !event.defaultPrevented) {
      setDirty(false);
    }
  });

  document.addEventListener("input", function (event) {
    var input = event.target;

    if (input.matches(".akr-url")) {
      var idRel = input.dataset.idRel;
      if (idRel) {
        var field = input.closest(".akr-field");
        var idInput = field ? field.querySelector('[data-rel="' + idRel + '"]') : null;
        if (idInput) idInput.value = "";
      }
      updatePreview(input);
    }

    var item = input.closest ? input.closest(".akr-item") : null;
    while (item) {
      updateItemPreview(item);
      item = item.parentElement ? item.parentElement.closest(".akr-item") : null;
    }
  });

  document.addEventListener("change", function (event) {
    if (event.target.matches(".akr-url")) updatePreview(event.target);
  });

  if (search) {
    search.addEventListener("input", function () {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(applySearch, 120);
    });

    search.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        search.value = "";
        applySearch();
        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        applySearch();
        var firstHit = document.querySelector(
          ".akr-section:not(.is-filtered) .akr-field.akr-hit"
        );
        if (firstHit) firstHit.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  }

  if (form) {
    form.addEventListener("input", function () {
      setDirty(true);
    });
    form.addEventListener("change", function () {
      setDirty(true);
    });
    form.addEventListener("submit", function () {
      setDirty(false);
    });
  }

  document.addEventListener("keydown", function (event) {
    if ((event.ctrlKey || event.metaKey) && (event.key === "s" || event.key === "S")) {
      var active = document.activeElement;
      var section = active && active.closest ? active.closest('[data-akr-section]') : null;
      var target = form;

      if (section && (section.dataset.akrSection === "json" || section.dataset.akrSection === "deploy")) {
        target = section.querySelector("form");
      }

      if (target) {
        event.preventDefault();
        if (target.requestSubmit) target.requestSubmit();
        else target.submit();
      }
    }
  });

  window.addEventListener("beforeunload", function (event) {
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = "";
  });

  window.addEventListener("scroll", updateActiveLink, { passive: true });

  function init() {
    assignAll();
    initSections();
    // Compact view: every repeater item starts collapsed. New/duplicated items
    // open automatically, and search opens the matching ones.
    setAllItemsCollapsed(true);
    updateActiveLink();
    setDirty(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
