(function () {
  const lessons = window.NEW_CONCEPT_LESSONS || [];
  const practiceTypes = [
    { id: "grammar", label: "语法练习" },
    { id: "vocab", label: "单词练习" }
  ];

  let activeLesson = lessons[0] || null;
  let activeTab = "lesson";
  let activeType = "grammar";
  let answersVisible = true;
  let translationsVisible = false;

  const els = {
    lessonNav: document.getElementById("lessonNav"),
    toolbarTitle: document.getElementById("toolbarTitle"),
    mainTabs: document.getElementById("mainTabs"),
    toggleAnswers: document.getElementById("toggleAnswers"),
    generateImages: document.getElementById("generateImages"),
    genPractice: document.getElementById("genPractice"),
    genKnowledge: document.getElementById("genKnowledge"),
    genAnswer: document.getElementById("genAnswer"),
    lessonTitle: document.getElementById("lessonTitle"),
    lessonSubtitle: document.getElementById("lessonSubtitle"),
    lessonBox: document.getElementById("lessonBox"),
    lessonLines: document.getElementById("lessonLines"),
    toggleTranslation: document.getElementById("toggleTranslation"),
    practicePanel: document.getElementById("practicePanel"),
    topicNav: document.getElementById("topicNav"),
    content: document.getElementById("content"),
    preview: document.getElementById("preview"),
    downloadLinks: document.getElementById("downloadLinks"),
    imagePreview: document.getElementById("imagePreview")
  };

  function init() {
    renderLessonNav();
    const hashState = parseHash();
    const hashLesson = lessons.find((lesson) => lesson.id === hashState.lessonId);
    if (hashLesson) activeLesson = hashLesson;
    if (hashState.tab === "lesson") {
      activeTab = "lesson";
    } else if (hashState.tab && practiceTypes.some((type) => type.id === hashState.tab)) {
      activeTab = hashState.tab;
      activeType = hashState.tab;
    }
    renderLesson();
    els.toggleAnswers.addEventListener("click", toggleAnswers);
    els.toggleTranslation.addEventListener("click", toggleTranslation);
    els.generateImages.addEventListener("click", generateImages);
    window.addEventListener("hashchange", handleHashChange);
  }

  function parseHash() {
    const raw = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    const [lessonId, tab] = raw.split("/");
    return { lessonId, tab };
  }

  function setHash() {
    const next = `${activeLesson.id}/${activeTab === "lesson" ? "lesson" : activeType}`;
    if (decodeURIComponent(window.location.hash.replace(/^#/, "")) !== next) {
      window.location.hash = next;
    }
  }

  function handleHashChange() {
    const hashState = parseHash();
    const lesson = lessons.find((item) => item.id === hashState.lessonId);
    let changed = false;
    if (lesson && lesson !== activeLesson) {
      activeLesson = lesson;
      answersVisible = true;
      changed = true;
    }
    if (hashState.tab === "lesson" && activeTab !== "lesson") {
      activeTab = "lesson";
      changed = true;
    } else if (hashState.tab && practiceTypes.some((type) => type.id === hashState.tab)) {
      if (hashState.tab !== activeTab || hashState.tab !== activeType) {
        activeTab = hashState.tab;
        activeType = hashState.tab;
        changed = true;
      }
    }
    if (changed) renderLesson();
  }

  function isPracticeTab(tab) {
    return practiceTypes.some((type) => type.id === tab);
  }

  function hasLessonContent(worksheet) {
    return Boolean((worksheet.lessonText || worksheet.lessonLines || []).length || (worksheet.lessonImages || []).length);
  }

  function getDefaultTabForLesson(lesson) {
    if (hasLessonContent(lesson.data)) return "lesson";
    return getDefaultTypeForLesson(lesson);
  }

  function ensureActiveTab(worksheet) {
    if (activeTab === "lesson") {
      if (!hasLessonContent(worksheet)) {
        activeType = getDefaultTypeForLesson(activeLesson);
        activeTab = activeType;
      }
      return;
    }

    if (!isPracticeTab(activeTab)) {
      activeTab = getDefaultTabForLesson(activeLesson);
    }

    if (isPracticeTab(activeTab)) {
      activeType = activeTab;
      if (!getSectionsForType(worksheet, activeType).length) {
        activeType = getDefaultTypeForLesson(activeLesson);
        activeTab = getSectionsForType(worksheet, activeType).length ? activeType : getDefaultTabForLesson(activeLesson);
      }
    }
  }

  function renderLessonNav() {
    els.lessonNav.innerHTML = "";
    lessons.forEach((lesson) => {
      const button = document.createElement("button");
      button.className = "lesson-button";
      button.type = "button";
      button.dataset.lessonId = lesson.id;
      button.textContent = lesson.menuTitle;
      button.addEventListener("click", () => {
        activeLesson = lesson;
        activeType = getDefaultTypeForLesson(lesson);
        activeTab = getDefaultTabForLesson(lesson);
        answersVisible = true;
        setHash();
        renderLesson();
      });
      els.lessonNav.appendChild(button);
    });
  }

  function getDefaultTypeForLesson(lesson) {
    const counts = getTypeCounts(lesson.data);
    if (counts.grammar > 0) return "grammar";
    if (counts.vocab > 0) return "vocab";
    return "grammar";
  }

  function renderLesson() {
    if (!activeLesson) return;
    const worksheet = activeLesson.data;
    ensureActiveTab(worksheet);

    document.body.classList.toggle("hide-answers", !answersVisible);
    els.toggleAnswers.textContent = answersVisible ? "隐藏网页答案" : "显示网页答案";
    els.toolbarTitle.textContent = activeLesson.menuTitle;
    els.lessonTitle.textContent = worksheet.title;
    els.lessonSubtitle.textContent = worksheet.subtitle;

    renderLessonText(worksheet);
    renderTabs(worksheet);
    if (isPracticeTab(activeTab)) {
      els.practicePanel.hidden = false;
      renderTopicNav(worksheet);
      renderSections(worksheet);
    } else {
      els.practicePanel.hidden = true;
      els.topicNav.innerHTML = "";
      els.content.innerHTML = "";
    }
    renderNavActive();
    clearPreview();
  }

  function renderLessonText(worksheet) {
    const lines = worksheet.lessonText || worksheet.lessonLines || [];
    const translations = worksheet.lessonTranslations || [];
    els.lessonLines.innerHTML = "";
    els.lessonBox.hidden = activeTab !== "lesson" || !hasLessonContent(worksheet);
    els.lessonBox.classList.toggle("hide-translation", !translationsVisible);
    els.toggleTranslation.textContent = translationsVisible ? "隐藏中文翻译" : "显示中文翻译";
    els.toggleTranslation.style.display = translations.length ? "" : "none";
    renderLessonImages(worksheet);
    lines.forEach((line, index) => {
      const row = document.createElement("p");
      const parsed = parseLessonLine(line, index);
      const translationText = translations[index] || "";
      row.className = parsed.className;
      if (parsed.speaker) {
        const speaker = document.createElement("span");
        speaker.className = "lesson-speaker";
        speaker.textContent = `${parsed.speaker}:`;
        const dialogue = document.createElement("span");
        dialogue.className = "lesson-dialogue";
        dialogue.textContent = parsed.text;
        row.append(speaker, dialogue);
      } else {
        row.textContent = parsed.text;
      }
      if (translationText) {
        const translation = document.createElement("span");
        translation.className = "lesson-translation";
        translation.textContent = translationText;
        row.appendChild(translation);
      }
      els.lessonLines.appendChild(row);
    });
  }

  function renderLessonImages(worksheet) {
    const images = worksheet.lessonImages || [];
    if (!images.length) return;
    const gallery = document.createElement("div");
    gallery.className = "lesson-image-gallery";
    images.forEach((item) => {
      const figure = document.createElement("figure");
      figure.className = "lesson-image-card";
      const img = document.createElement("img");
      img.src = item.src;
      img.alt = item.alt || item.title || "课文配图";
      img.loading = "lazy";
      figure.appendChild(img);
      if (item.title) {
        const caption = document.createElement("figcaption");
        caption.textContent = item.title;
        figure.appendChild(caption);
      }
      gallery.appendChild(figure);
    });
    els.lessonLines.appendChild(gallery);
  }

  function toggleTranslation() {
    translationsVisible = !translationsVisible;
    els.lessonBox.classList.toggle("hide-translation", !translationsVisible);
    els.toggleTranslation.textContent = translationsVisible ? "隐藏中文翻译" : "显示中文翻译";
  }

  function parseLessonLine(line, index) {
    if (index === 0 || /^Lesson\s+\d/i.test(line)) {
      return { className: "lesson-text-line lesson-text-heading", text: line };
    }
    const dialogueMatch = String(line).match(/^([^:：]{1,24})[:：]\s*(.*)$/);
    if (dialogueMatch) {
      return {
        className: "lesson-text-line",
        speaker: dialogueMatch[1].trim(),
        text: dialogueMatch[2].trim()
      };
    }
    return { className: "lesson-text-line lesson-text-scene", text: line };
  }

  function renderTabs(worksheet) {
    const counts = getTypeCounts(worksheet);
    const tabs = [
      { id: "lesson", label: "课文", disabled: !hasLessonContent(worksheet) },
      ...practiceTypes.map((type) => ({
        ...type,
        disabled: counts[type.id] === 0
      }))
    ];
    els.mainTabs.innerHTML = "";
    tabs.forEach((tab) => {
      const button = document.createElement("button");
      button.className = "tab-button";
      button.type = "button";
      button.dataset.tab = tab.id;
      button.textContent = tab.label;
      button.classList.toggle("active", tab.id === activeTab);
      button.disabled = tab.disabled;
      button.addEventListener("click", () => {
        activeTab = tab.id;
        if (isPracticeTab(tab.id)) {
          activeType = tab.id;
          answersVisible = true;
        }
        setHash();
        renderLesson();
      });
      els.mainTabs.appendChild(button);
    });
  }

  function renderTopicNav(worksheet) {
    const sections = getSectionsForType(worksheet, activeType);
    els.topicNav.innerHTML = "";
    sections.forEach((section, index) => {
      const link = document.createElement("a");
      link.className = "topic-link";
      link.href = `#${activeLesson.id}/${activeType}/${index + 1}`;
      link.textContent = `${index + 1}. ${shortTopicTitle(section.title)}`;
      link.addEventListener("click", (event) => {
        event.preventDefault();
        const target = document.getElementById(getSectionDomId(index));
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      els.topicNav.appendChild(link);
    });
  }

  function renderNavActive() {
    els.lessonNav.querySelectorAll(".lesson-button").forEach((button) => {
      button.classList.toggle("active", button.dataset.lessonId === activeLesson.id);
    });
  }

  function renderSections(worksheet) {
    const sections = getSectionsForType(worksheet, activeType);
    els.content.innerHTML = "";
    if (!sections.length) {
      const empty = document.createElement("section");
      empty.className = "section";
      empty.innerHTML = `<div class="section-header"><h2>暂无${activeType === "vocab" ? "单词" : "语法"}练习</h2></div>`;
      els.content.appendChild(empty);
      return;
    }

    sections.forEach((section, sectionIndex) => {
      const sectionEl = document.createElement("section");
      sectionEl.className = "section";
      sectionEl.id = getSectionDomId(sectionIndex);

      const header = document.createElement("div");
      header.className = "section-header";
      header.innerHTML = `<h2>${escapeHtml(section.title)}</h2><div class="importance">${escapeHtml(section.importance)}</div>`;
      sectionEl.appendChild(header);

      const explanation = document.createElement("div");
      explanation.className = "explanation";
      explanation.innerHTML = `<ul>${section.explanation.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
      sectionEl.appendChild(explanation);

      const questions = document.createElement("div");
      questions.className = "questions";
      section.questions.forEach((q, questionIndex) => {
        const number = `${sectionIndex + 1}-${questionIndex + 1}`;
        const qEl = document.createElement("article");
        qEl.className = "question";
        qEl.innerHTML = `
          <div class="q-line">
            <div class="q-no">${number}</div>
            <div class="tag">${escapeHtml(q.type)}</div>
            <div class="prompt">${escapeHtml(q.prompt)}</div>
          </div>
          <div class="answer"><strong>答案：</strong>${escapeHtml(q.answer)}<span class="note">解析：${escapeHtml(q.note)}</span></div>
        `;
        questions.appendChild(qEl);
      });
      sectionEl.appendChild(questions);
      els.content.appendChild(sectionEl);
    });
  }

  function toggleAnswers() {
    answersVisible = !answersVisible;
    document.body.classList.toggle("hide-answers", !answersVisible);
    els.toggleAnswers.textContent = answersVisible ? "隐藏网页答案" : "显示网页答案";
  }

  function generateImages() {
    if (!activeLesson) return;
    const modes = getSelectedImageModes();
    if (!modes.length) {
      window.alert("请至少勾选一种要生成的图片。");
      return;
    }

    clearPreview();
    const worksheet = getFilteredWorksheet(activeLesson.data, activeType);
    modes.forEach((mode) => {
      const canvas = makeCanvas(worksheet, mode);
      const url = canvas.toDataURL("image/png");
      const filename = makeImageFilename(activeLesson.data, activeType, mode.fileSuffix);
      const link = makeDownloadLink(url, filename, mode.downloadLabel);
      els.downloadLinks.appendChild(link);

      const img = new Image();
      img.alt = mode.downloadLabel;
      img.src = url;
      els.imagePreview.appendChild(img);
      link.click();
    });
    els.preview.classList.add("visible");
  }

  function getSelectedImageModes() {
    const modes = [];
    if (els.genPractice.checked) {
      modes.push({
        fileSuffix: "",
        downloadLabel: "下载练习图",
        titleSuffix: "练习图",
        includeKnowledge: false,
        showAnswers: false
      });
    }
    if (els.genKnowledge.checked) {
      modes.push({
        fileSuffix: "带知识",
        downloadLabel: "下载带专题知识的练习图",
        titleSuffix: "带专题知识的练习图",
        includeKnowledge: true,
        showAnswers: false
      });
    }
    if (els.genAnswer.checked) {
      modes.push({
        fileSuffix: "完整图",
        downloadLabel: "下载练习+专题知识+答案图",
        titleSuffix: "练习+专题知识+答案图",
        includeKnowledge: true,
        showAnswers: true
      });
    }
    return modes;
  }

  function makeImageFilename(worksheet, type, suffix) {
    const typeLabel = type === "vocab" ? "单词练习" : "语法练习";
    const lessonTitle = worksheet.title.replace(/\s*专题练习\s*$/, "");
    const parts = [lessonTitle, typeLabel];
    if (suffix) parts.push(suffix);
    return `${parts.join(" ")}.png`;
  }

  function makeCanvas(worksheet, mode) {
    const width = 1240;
    const marginX = 72;
    const maxWidth = width - marginX * 2;
    const temp = document.createElement("canvas");
    const tempCtx = temp.getContext("2d");
    tempCtx.textBaseline = "top";
    const layout = [];
    let y = 62;

    function addTextBlock(kind, text, options = {}) {
      const font = options.font || "28px Microsoft YaHei, SimHei, Arial";
      const lineHeight = options.lineHeight || 40;
      const x = options.x || marginX;
      const w = options.width || maxWidth;
      const lines = wrapLines(tempCtx, text, w, font);
      layout.push({ kind, lines, x, y, w, font, lineHeight });
      y += lines.length * lineHeight + (options.after || 0);
    }

    addTextBlock("title", `${worksheet.title} - ${mode.titleSuffix}`, {
      font: "bold 42px Microsoft YaHei, SimHei, Arial",
      lineHeight: 54,
      after: 8
    });
    addTextBlock("subtitle", `${worksheet.subtitle} | ${activeType === "vocab" ? "单词练习" : "语法练习"}`, {
      font: "24px Microsoft YaHei, SimHei, Arial",
      lineHeight: 34,
      after: 24
    });

    worksheet.sections.forEach((section, sectionIndex) => {
      y += 10;
      layout.push({ kind: "sectionBox", x: marginX, y, w: maxWidth, h: 52 });
      addTextBlock("sectionTitle", section.title, {
        x: marginX + 18,
        width: maxWidth - 36,
        font: "bold 27px Microsoft YaHei, SimHei, Arial",
        lineHeight: 36,
        after: 16
      });

      if (mode.includeKnowledge) {
        addTextBlock("importance", section.importance, {
          font: "bold 22px Microsoft YaHei, SimHei, Arial",
          lineHeight: 32,
          after: 8
        });
        section.explanation.forEach((item) => {
          addTextBlock("explanation", `· ${item}`, {
            x: marginX + 10,
            width: maxWidth - 10,
            font: "22px Microsoft YaHei, SimHei, Arial",
            lineHeight: 32,
            after: 2
          });
        });
        y += 8;
      }

      section.questions.forEach((q, questionIndex) => {
        const number = `${sectionIndex + 1}-${questionIndex + 1}`;
        const promptPrefix = `${number}. 【${q.type}】`;
        const promptLines = wrapLines(tempCtx, `${promptPrefix}${q.prompt}`, maxWidth, "24px Microsoft YaHei, SimHei, Arial");
        const answerLines = mode.showAnswers ? wrapLines(tempCtx, `答案：${q.answer}`, maxWidth - 30, "22px Microsoft YaHei, SimHei, Arial") : [];
        const noteLines = mode.showAnswers ? wrapLines(tempCtx, `解析：${q.note}`, maxWidth - 30, "21px Microsoft YaHei, SimHei, Arial") : [];
        const blankLines = getBlankLineCount(q.type);
        const blankHeight = blankLines * 34 + 24;
        const answerHeight = answerLines.length * 31 + noteLines.length * 30 + 42;
        const questionHeight = promptLines.length * 34 + 18 + (mode.showAnswers ? answerHeight : blankHeight);
        layout.push({
          kind: "question",
          x: marginX,
          y,
          w: maxWidth,
          h: questionHeight,
          promptLines,
          answerLines,
          noteLines,
          blankLines,
          showAnswers: mode.showAnswers
        });
        y += questionHeight + 8;
      });

      y += 16;
    });

    y += 34;
    addTextBlock("footer", worksheet.footer, {
      font: "23px Microsoft YaHei, SimHei, Arial",
      lineHeight: 32,
      after: 30
    });

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = Math.ceil(y);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textBaseline = "top";

    layout.forEach((item) => {
      if (item.kind === "sectionBox") {
        ctx.fillStyle = "#eaf2ff";
        roundRect(ctx, item.x, item.y, item.w, item.h, 12, true, false);
        return;
      }
      if (item.kind === "question") {
        drawQuestion(ctx, item);
        return;
      }
      drawTextLines(ctx, item);
    });

    return canvas;
  }

  function drawTextLines(ctx, item) {
    const colorMap = {
      title: "#172033",
      subtitle: "#647084",
      sectionTitle: "#164f9f",
      importance: "#1f6feb",
      explanation: "#263247",
      footer: "#172033"
    };
    ctx.font = item.font;
    ctx.fillStyle = colorMap[item.kind] || "#172033";
    item.lines.forEach((line, index) => {
      ctx.fillText(line, item.x, item.y + index * item.lineHeight);
    });
  }

  function drawQuestion(ctx, item) {
    const { x, y, w, h, promptLines, answerLines, noteLines, showAnswers } = item;
    ctx.strokeStyle = "#d8dee9";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x + w, y - 4);
    ctx.stroke();

    ctx.font = "24px Microsoft YaHei, SimHei, Arial";
    ctx.fillStyle = "#172033";
    promptLines.forEach((line, index) => {
      const firstMatch = index === 0 ? line.match(/^([0-9]+-[0-9]+\. )/) : null;
      if (firstMatch) {
        ctx.fillStyle = "#1f6feb";
        ctx.font = "bold 24px Microsoft YaHei, SimHei, Arial";
        ctx.fillText(firstMatch[1], x, y + index * 34);
        const numberWidth = ctx.measureText(firstMatch[1]).width;
        ctx.fillStyle = "#172033";
        ctx.font = "24px Microsoft YaHei, SimHei, Arial";
        ctx.fillText(line.slice(firstMatch[1].length), x + numberWidth + 2, y + index * 34);
      } else {
        ctx.fillText(line, x, y + index * 34);
      }
    });

    const afterPromptY = y + promptLines.length * 34 + 10;
    if (!showAnswers) {
      drawBlankAnswerArea(ctx, item, afterPromptY);
      return;
    }

    ctx.fillStyle = "#f7f9fc";
    ctx.strokeStyle = "#e2e8f0";
    roundRect(ctx, x + 12, afterPromptY, w - 24, h - promptLines.length * 34 - 24, 10, true, true);

    let ay = afterPromptY + 14;
    ctx.font = "bold 22px Microsoft YaHei, SimHei, Arial";
    ctx.fillStyle = "#138a56";
    const answerLabel = "答案：";
    ctx.fillText(answerLabel, x + 28, ay);
    const labelWidth = ctx.measureText(answerLabel).width;
    ctx.font = "22px Microsoft YaHei, SimHei, Arial";
    ctx.fillStyle = "#172033";
    answerLines.forEach((line, index) => {
      const text = index === 0 && line.startsWith(answerLabel) ? line.slice(answerLabel.length) : line;
      ctx.fillText(text, x + 28 + (index === 0 ? labelWidth : 0), ay + index * 31);
    });
    ay += answerLines.length * 31 + 8;

    ctx.font = "21px Microsoft YaHei, SimHei, Arial";
    ctx.fillStyle = "#647084";
    noteLines.forEach((line, index) => {
      ctx.fillText(line, x + 28, ay + index * 30);
    });
  }

  function drawBlankAnswerArea(ctx, item, topY) {
    const { x, w, blankLines } = item;
    const label = "答：";
    const boxX = x + 16;
    const labelY = topY + 12;
    ctx.font = "22px Microsoft YaHei, SimHei, Arial";
    ctx.fillStyle = "#5e6a7c";
    ctx.fillText(label, boxX, labelY);
    const labelWidth = ctx.measureText(label).width;
    const startX = boxX + labelWidth + 10;
    const endX = x + w - 28;
    ctx.strokeStyle = "#c9d2df";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 8]);
    for (let i = 0; i < blankLines; i += 1) {
      const lineY = topY + 35 + i * 34;
      ctx.beginPath();
      ctx.moveTo(i === 0 ? startX : boxX, lineY);
      ctx.lineTo(endX, lineY);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  function getTypeCounts(worksheet) {
    const counts = { grammar: 0, vocab: 0 };
    worksheet.sections.forEach((section) => {
      counts[getSectionType(section)] += 1;
    });
    return counts;
  }

  function getSectionsForType(worksheet, type) {
    return worksheet.sections.filter((section) => getSectionType(section) === type);
  }

  function getFilteredWorksheet(worksheet, type) {
    return {
      ...worksheet,
      sections: getSectionsForType(worksheet, type)
    };
  }

  function getSectionType(section) {
    const title = section.title || "";
    const vocabQuestionCount = section.questions.filter((q) => q.type === "词汇题").length;
    if (title.includes("单词") || title.includes("词汇") || vocabQuestionCount > section.questions.length / 2) {
      return "vocab";
    }
    return "grammar";
  }

  function getSectionDomId(sectionIndex) {
    return `section-${activeLesson.id}-${activeType}-${sectionIndex + 1}`;
  }

  function shortTopicTitle(title) {
    return title.replace(/^专题[一二三四五六七八九十十一十二]+[:：]\s*/, "");
  }

  function getBlankLineCount(type) {
    if (type === "知识点" || type === "场景题" || type === "综合题") return 2;
    return 1;
  }

  function clearPreview() {
    els.preview.classList.remove("visible");
    els.downloadLinks.innerHTML = "";
    els.imagePreview.innerHTML = "";
  }

  function wrapLines(ctx, text, maxWidth, font) {
    ctx.font = font;
    const result = [];
    const paragraphs = String(text).split(/\n/);
    paragraphs.forEach((paragraph) => {
      let line = "";
      const chars = Array.from(paragraph);
      chars.forEach((char) => {
        const testLine = line + char;
        if (ctx.measureText(testLine).width > maxWidth && line) {
          result.push(line);
          line = char;
        } else {
          line = testLine;
        }
      });
      result.push(line);
    });
    return result;
  }

  function roundRect(ctx, x, y, width, height, radius, fill, stroke) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  function makeDownloadLink(url, filename, label) {
    const link = document.createElement("a");
    link.className = "download-link";
    link.href = url;
    link.download = filename;
    link.textContent = label;
    return link;
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  init();
})();
