import {
  MAX_PROFILES,
  emptyProfile,
  isMeaningfulProfile,
  normalizeLoraEntry,
  normalizeProfileDataValue,
  profileContent,
  profileKey,
  profileSavedId,
  profileSavedName,
  profileSnapshot,
  withSavedMeta,
  wrapProfileIndex,
} from "./profile_data.js";

const PROFILE_EXISTS_CODE = "profile_exists";

/**
 * Owns profile and LoRA-row mutations while leaving canvas rendering and node
 * lifecycle installation with their existing owners.
 */
export function createLoraPresetProfileMutations({
  findWidget,
  widgetValue,
  setWidgetValue,
  lorasWidgetValue,
  setLorasWidgetValue,
  getCanvasWidgets,
  text,
  formatText,
  apiClient,
  errorMessage = (error) => error?.message || String(error),
  host = globalThis.window,
}) {
  const profileTokens = new Map();
  const verifiedProfileProvenance = new WeakMap();
  const provenanceVerificationRevisions = new WeakMap();
  // Slot numbers survive a profile switch, but not deletion or workflow reload.
  const profileRequests = new WeakMap();

  function requestsFor(node) {
    if (!profileRequests.has(node)) {
      profileRequests.set(node, { saves: new Map(), rowOrder: new Map() });
    }
    return profileRequests.get(node);
  }

  function invalidateProfileRequests(node) {
    profileRequests.delete(node);
  }

  function rememberProfileTokens(profiles) {
    if (Array.isArray(profiles)) {
      profileTokens.clear();
    }
    for (const profile of Array.isArray(profiles) ? profiles : [profiles]) {
      const name = String(profile?.name || "").trim().toLowerCase();
      if (!name) {
        continue;
      }
      if (typeof profile?.profile_id === "string" && profile.profile_id && Number.isInteger(profile?.revision) && profile.revision >= 0) {
        profileTokens.set(name, {
          profile_id: profile.profile_id,
          revision: profile.revision,
        });
      } else {
        profileTokens.delete(name);
      }
    }
  }

  function profileToken(name) {
    return profileTokens.get(String(name || "").trim().toLowerCase()) || null;
  }

  function profileProvenanceSignature(profile) {
    const savedName = profileSavedName(profile);
    const savedProfileId = profileSavedId(profile);
    const savedSnapshot = String(profile?.saved_snapshot || "");
    if (!savedName || !savedProfileId || !savedSnapshot) {
      return "";
    }
    return JSON.stringify([savedName.toLowerCase(), savedProfileId, savedSnapshot]);
  }

  function verifiedProvenanceFor(node) {
    let verified = verifiedProfileProvenance.get(node);
    if (!verified) {
      verified = new Map();
      verifiedProfileProvenance.set(node, verified);
    }
    return verified;
  }

  function markProfileProvenanceVerified(node, key, profile) {
    const signature = profileProvenanceSignature(profile);
    if (signature) {
      verifiedProvenanceFor(node).set(key, signature);
    }
  }

  function storedProfileMatches(profile, candidate) {
    if (
      String(profile?.name || "").trim().toLowerCase()
        !== profileSavedName(candidate).toLowerCase()
      || String(profile?.profile_id || "").trim().toLowerCase()
        !== profileSavedId(candidate)
    ) {
      return false;
    }
    const savedSnapshot = String(candidate?.saved_snapshot || "");
    const storedProfiles = normalizeProfileDataValue(profile?.profile_data);
    return Object.values(storedProfiles).some(
      (storedProfile) => profileSnapshot(storedProfile) === savedSnapshot,
    );
  }

  async function verifyProfileProvenance(node) {
    const revision = (provenanceVerificationRevisions.get(node) || 0) + 1;
    provenanceVerificationRevisions.set(node, revision);
    verifiedProfileProvenance.set(node, new Map());

    const data = parseProfileData(findWidget(node, "profile_data"));
    const candidates = Object.entries(data).filter(
      ([, profile]) => profileProvenanceSignature(profile),
    );
    if (!candidates.length || typeof apiClient?.loadProfile !== "function") {
      return 0;
    }

    const loadsByName = new Map();
    function loadCurrentProfile(name) {
      const key = String(name || "").trim().toLowerCase();
      if (!loadsByName.has(key)) {
        loadsByName.set(
          key,
          apiClient.loadProfile(name)
            .then((response) => response?.profile || null)
            .catch(() => null),
        );
      }
      return loadsByName.get(key);
    }

    const verified = new Map();
    await Promise.all(candidates.map(async ([key, candidate]) => {
      const storedProfile = await loadCurrentProfile(profileSavedName(candidate));
      if (storedProfileMatches(storedProfile, candidate)) {
        verified.set(key, profileProvenanceSignature(candidate));
      }
    }));

    if (provenanceVerificationRevisions.get(node) !== revision) {
      return 0;
    }
    const currentData = parseProfileData(findWidget(node, "profile_data"));
    for (const [key, signature] of [...verified]) {
      if (profileProvenanceSignature(currentData[key]) !== signature) {
        verified.delete(key);
      } else {
        verifiedProvenanceFor(node).set(key, signature);
      }
    }
    renderProfileBar(node);
    node.setDirtyCanvas?.(true, true);
    return verified.size;
  }

  function renderProfileBar(node) {
    getCanvasWidgets()?.renderProfileBar(node);
  }

  function renderLoraWidgets(node) {
    getCanvasWidgets()?.renderLoraWidgets(node);
  }

  function parseProfileData(widget) {
    return normalizeProfileDataValue(widgetValue(widget, "{}"));
  }

  function writeProfileData(widget, data) {
    setWidgetValue(widget, JSON.stringify(data));
  }

  function profileCount(node) {
    return Math.max(1, Math.min(MAX_PROFILES, Number.parseInt(widgetValue(findWidget(node, "profile_count"), 4), 10) || 4));
  }

  function selectedProfileIndex(node) {
    return wrapProfileIndex(widgetValue(findWidget(node, "profile_index"), 1), profileCount(node));
  }

  function activeProfileIndex(node) {
    return wrapProfileIndex(node.__easyuseAnimaActiveProfileIndex || selectedProfileIndex(node), profileCount(node));
  }

  function setProfileIndex(node, index) {
    node.__easyuseAnimaSuppressProfileIndexCallback = true;
    try {
      setWidgetValue(findWidget(node, "profile_index"), wrapProfileIndex(index, profileCount(node)));
    } finally {
      node.__easyuseAnimaSuppressProfileIndexCallback = false;
    }
  }

  function setProfileCount(node, count) {
    node.__easyuseAnimaSuppressProfileCountCallback = true;
    try {
      setWidgetValue(findWidget(node, "profile_count"), Math.max(1, Math.min(MAX_PROFILES, Number.parseInt(count, 10) || 1)));
    } finally {
      node.__easyuseAnimaSuppressProfileCountCallback = false;
    }
  }

  function scrollProfileBarTo(node, index) {
    const bar = node.__easyuseAnimaProfileBar;
    if (!bar) {
      return;
    }
    const canvasWidgets = getCanvasWidgets();
    const visibleRows = canvasWidgets?.profileVisibleRows || 1;
    const count = profileCount(node);
    const maxOffset = Math.max(0, count - visibleRows);
    const target = wrapProfileIndex(index, count);
    if (target <= (bar.scrollOffset || 0)) {
      bar.scrollOffset = Math.max(0, target - 1);
    } else if (target > (bar.scrollOffset || 0) + visibleRows) {
      bar.scrollOffset = Math.max(0, Math.min(maxOffset, target - visibleRows));
    }
  }

  function currentProfileContent(node) {
    return {
      style_prompt: String(widgetValue(findWidget(node, "style_prompt"), "")),
      loras: lorasWidgetValue(node).map(normalizeLoraEntry).filter((entry) => entry.name),
    };
  }

  function saveProfile(node, index) {
    if (node.__easyuseAnimaLoadingProfile) {
      return;
    }
    const dataWidget = findWidget(node, "profile_data");
    if (!dataWidget) {
      return;
    }
    const data = parseProfileData(dataWidget);
    const key = profileKey(index);
    data[key] = withSavedMeta(currentProfileContent(node), data[key]);
    writeProfileData(dataWidget, data);
  }

  function saveCurrentProfile(node) {
    saveProfile(node, activeProfileIndex(node));
  }

  function loadProfile(node, index, options = {}) {
    const dataWidget = findWidget(node, "profile_data");
    if (!dataWidget) {
      return;
    }
    const data = parseProfileData(dataWidget);
    const key = profileKey(index);
    if (!Object.prototype.hasOwnProperty.call(data, key)) {
      data[key] = options.initializeFromCurrent ? currentProfileContent(node) : emptyProfile(index);
      writeProfileData(dataWidget, data);
    }
    const profile = data[key] || emptyProfile(index);
    node.__easyuseAnimaLoadingProfile = true;
    try {
      setWidgetValue(findWidget(node, "style_prompt"), String(profile.style_prompt || ""));
      setLorasWidgetValue(node, Array.isArray(profile.loras) ? profile.loras : []);
    } finally {
      node.__easyuseAnimaLoadingProfile = false;
    }
  }

  function switchProfile(node, index) {
    const nextIndex = wrapProfileIndex(index, profileCount(node));
    const currentIndex = activeProfileIndex(node);
    if (nextIndex === currentIndex) {
      renderProfileBar(node);
      return;
    }
    saveProfile(node, currentIndex);
    setProfileIndex(node, nextIndex);
    node.__easyuseAnimaActiveProfileIndex = nextIndex;
    loadProfile(node, nextIndex);
    scrollProfileBarTo(node, nextIndex);
    renderProfileBar(node);
    node.setDirtyCanvas?.(true, true);
  }

  function addProfile(node) {
    const count = profileCount(node);
    if (count >= MAX_PROFILES) {
      return;
    }
    saveCurrentProfile(node);
    const nextIndex = count + 1;
    const dataWidget = findWidget(node, "profile_data");
    const data = parseProfileData(dataWidget);
    data[profileKey(nextIndex)] = emptyProfile(nextIndex);
    writeProfileData(dataWidget, data);
    setProfileCount(node, nextIndex);
    switchProfile(node, nextIndex);
  }

  function deleteProfile(node, index) {
    const count = profileCount(node);
    if (count <= 1 || !host.confirm?.(formatText("profile.deleteConfirm", { index }))) {
      return;
    }
    invalidateProfileRequests(node);
    const data = parseProfileData(findWidget(node, "profile_data"));
    const nextData = {};
    let nextWriteIndex = 1;
    for (let sourceIndex = 1; sourceIndex <= count; sourceIndex += 1) {
      if (sourceIndex === index) {
        continue;
      }
      nextData[profileKey(nextWriteIndex)] = data[profileKey(sourceIndex)] || emptyProfile(nextWriteIndex);
      nextWriteIndex += 1;
    }
    writeProfileData(findWidget(node, "profile_data"), nextData);
    setProfileCount(node, count - 1);
    const nextActive = Math.min(index, count - 1);
    node.__easyuseAnimaActiveProfileIndex = nextActive;
    setProfileIndex(node, nextActive);
    loadProfile(node, nextActive);
    scrollProfileBarTo(node, nextActive);
    renderProfileBar(node);
    node.setDirtyCanvas?.(true, true);
  }

  function selectedProfilePayload(node) {
    saveCurrentProfile(node);
    const index = activeProfileIndex(node);
    const data = parseProfileData(findWidget(node, "profile_data"));
    return {
      profile_count: 1,
      profile_index: 1,
      profile_data: { "1": profileContent(data[profileKey(index)]) },
    };
  }

  function profileSaveStatus(node, index) {
    const key = profileKey(index);
    const profile = parseProfileData(findWidget(node, "profile_data"))[key] || {};
    const savedName = profileSavedName(profile);
    const signature = profileProvenanceSignature(profile);
    if (!signature || verifiedProfileProvenance.get(node)?.get(key) !== signature) {
      return { state: "unsaved", labelKey: "profile.unsaved", savedName: "" };
    }
    const dirty = String(profile.saved_snapshot || "") !== profileSnapshot(profile);
    return { state: dirty ? "changed" : "saved", labelKey: dirty ? "profile.changed" : "profile.saved", savedName };
  }

  function markProfileSaved(node, key, submitted, savedProfile) {
    const savedName = String(savedProfile?.name || "").trim();
    const savedProfileId = String(savedProfile?.profile_id || "").trim().toLowerCase();
    if (!savedName || !savedProfileId) {
      return;
    }
    saveCurrentProfile(node);
    const dataWidget = findWidget(node, "profile_data");
    const data = parseProfileData(dataWidget);
    Object.assign(data[key], {
      saved_name: savedName,
      saved_profile_id: savedProfileId,
      saved_snapshot: profileSnapshot(submitted),
    });
    writeProfileData(dataWidget, data);
    markProfileProvenanceVerified(node, key, data[key]);
  }

  function appendProfilePayload(node, payload, options = {}) {
    saveCurrentProfile(node);
    const profile = payload?.profile || payload || {};
    const incomingData = normalizeProfileDataValue(profile.profile_data);
    const savedName = String(profile.name || "").trim();
    const savedProfileId = String(profile.profile_id || "").trim().toLowerCase();
    const incomingCount = Math.max(1, Math.min(MAX_PROFILES, Number.parseInt(profile.profile_count, 10) || Object.keys(incomingData).length || 1));
    const incomingProfiles = [];
    for (let sourceIndex = 1; sourceIndex <= incomingCount; sourceIndex += 1) {
      const sourceProfile = incomingData[profileKey(sourceIndex)];
      if (isMeaningfulProfile(sourceProfile)) {
        incomingProfiles.push({ sourceIndex, content: profileContent(sourceProfile) });
      }
    }
    if (!incomingProfiles.length) {
      host.alert?.(text("profile.noNonEmpty"));
      return;
    }
    const currentCount = profileCount(node);
    const available = MAX_PROFILES - currentCount;
    if (available <= 0) {
      host.alert?.(formatText("profile.maxReached", { max: MAX_PROFILES }));
      return;
    }
    const appendCount = Math.min(incomingProfiles.length, available);
    const targetStart = currentCount + 1;
    const data = parseProfileData(findWidget(node, "profile_data"));
    for (let offset = 0; offset < appendCount; offset += 1) {
      const targetIndex = targetStart + offset;
      const content = incomingProfiles[offset].content;
      data[profileKey(targetIndex)] = savedName && savedProfileId
        ? {
          ...content,
          saved_name: savedName,
          saved_profile_id: savedProfileId,
          saved_snapshot: profileSnapshot(content),
        }
        : content;
      if (options.verified) {
        markProfileProvenanceVerified(
          node,
          profileKey(targetIndex),
          data[profileKey(targetIndex)],
        );
      }
    }
    if (appendCount < incomingProfiles.length) {
      host.alert?.(formatText("profile.partialLoad", { count: appendCount, max: MAX_PROFILES }));
    }
    const selectedSourceIndex = wrapProfileIndex(profile.profile_index || 1, incomingCount);
    const selectedOffset = incomingProfiles.findIndex((item) => item.sourceIndex === selectedSourceIndex);
    const nextIndex = targetStart + Math.max(0, Math.min(appendCount - 1, selectedOffset < 0 ? 0 : selectedOffset));
    setProfileCount(node, currentCount + appendCount);
    writeProfileData(findWidget(node, "profile_data"), data);
    setProfileIndex(node, nextIndex);
    node.__easyuseAnimaActiveProfileIndex = nextIndex;
    loadProfile(node, nextIndex);
    scrollProfileBarTo(node, nextIndex);
    renderProfileBar(node);
    renderLoraWidgets(node);
    node.setDirtyCanvas?.(true, true);
  }

  async function saveProfileSet(node) {
    const name = host.prompt?.(text("profile.savePrompt"));
    if (name == null) {
      return;
    }
    const trimmedName = name.trim();
    if (!trimmedName) {
      host.alert?.(text("profile.nameRequired"));
      return;
    }
    const payload = selectedProfilePayload(node);
    const key = profileKey(activeProfileIndex(node));
    const request = {};
    requestsFor(node).saves.set(key, request);
    const isCurrent = () => profileRequests.get(node)?.saves.get(key) === request;
    try {
      let data;
      try {
        data = await apiClient.saveProfile(trimmedName, payload, false);
      } catch (error) {
        if (!isCurrent()) return;
        if (error?.code !== PROFILE_EXISTS_CODE) {
          throw error;
        }
        const confirmed = host.confirm?.(
          formatText("profile.overwriteConfirm", { name: trimmedName }),
        );
        if (!confirmed) {
          return;
        }
        let overwriteToken = profileToken(trimmedName);
        if (!overwriteToken) {
          const current = await apiClient.loadProfile(trimmedName);
          if (!isCurrent()) return;
          rememberProfileTokens(current?.profile);
          overwriteToken = profileToken(current?.profile?.name);
        }
        data = await apiClient.saveProfile(
          trimmedName,
          payload,
          true,
          overwriteToken,
        );
      }
      if (!isCurrent()) return;
      rememberProfileTokens(data?.profile);
      markProfileSaved(node, key, payload.profile_data["1"], data?.profile);
      renderProfileBar(node);
      node.setDirtyCanvas?.(true, true);
    } catch (error) {
      host.alert?.(formatText("profile.saveFailed", { message: errorMessage(error) }));
    }
  }

  async function loadProfileSet(node, profileOrName) {
    try {
      rememberProfileTokens(profileOrName);
      const name = String(profileOrName?.name || profileOrName || "").trim();
      const data = await apiClient.loadProfile(name);
      rememberProfileTokens(data?.profile);
      appendProfilePayload(node, data.profile, { verified: true });
    } catch (error) {
      host.alert?.(formatText("profile.loadFailed", { message: errorMessage(error) }));
    }
  }

  function beginLoraFix(node, rowIndex = null) {
    saveCurrentProfile(node);
    const requests = requestsFor(node);
    const rowOrder = new Map(requests.rowOrder);
    const key = profileKey(activeProfileIndex(node));
    const widget = findWidget(node, "profile_data");
    const profiles = parseProfileData(widget);
    const payload = rowIndex === null ? {
      profile_count: profileCount(node),
      profile_index: activeProfileIndex(node),
      profile_data: profiles,
    } : {
      profile_count: 1,
      profile_index: 1,
      profile_data: { "1": { style_prompt: "", loras: [profiles[key].loras[rowIndex]] } },
    };

    function apply(fixed) {
      if (profileRequests.get(node) !== requests || !fixed?.length) {
        return 0;
      }
      saveCurrentProfile(node);
      const data = parseProfileData(widget);
      const active = profileKey(activeProfileIndex(node));
      let changed = 0;
      let activeChanged = false;
      // Only rename rows still at their submitted position. The server's
      // normalized profile copy lacks saved metadata and later local edits.
      for (const { profile, from, to } of fixed) {
        const target = rowIndex === null ? profile : key;
        if (requests.rowOrder.get(target) !== rowOrder.get(target)) {
          continue;
        }
        const rows = data[target]?.loras || [];
        const submitted = payload.profile_data[profile].loras;
        const index = rowIndex ?? submitted.findIndex(
          (entry, i) => entry.name === from && rows[i]?.name === from,
        );
        if (rows[index]?.name !== from) {
          continue;
        }
        rows[index].name = to;
        changed += 1;
        activeChanged ||= target === active;
      }
      if (changed) {
        writeProfileData(widget, data);
        if (activeChanged) {
          setLorasWidgetValue(node, data[active].loras);
        }
        node.setDirtyCanvas?.(true, true);
      }
      return changed;
    }

    return { payload, apply };
  }

  function mutateLoras(node, mutator, options = {}) {
    const loras = lorasWidgetValue(node).map(normalizeLoraEntry);
    mutator(loras);
    setLorasWidgetValue(node, loras, options);
    saveCurrentProfile(node);
  }

  function addLoraEntry(node, entry) {
    const nextEntry = normalizeLoraEntry(entry);
    if (!nextEntry.name) {
      return;
    }
    mutateLoras(node, (loras) => {
      const existing = loras.find((lora) => lora.name === nextEntry.name);
      if (existing) {
        Object.assign(existing, nextEntry);
      } else {
        loras.push(nextEntry);
      }
    });
  }

  function updateLoraEntry(node, index, patch, options = {}) {
    mutateLoras(node, (loras) => {
      if (!loras[index]) {
        return;
      }
      const current = loras[index];
      const oldStrength = Number(current.strength ?? 1);
      const oldClip = current.strengthTwo == null ? oldStrength : Number(current.strengthTwo);
      Object.assign(current, patch);
      if (Object.prototype.hasOwnProperty.call(patch, "strength") && Math.abs(oldClip - oldStrength) < 0.0001) {
        current.strengthTwo = null;
      }
    }, options);
  }

  function removeLoraEntry(node, index) {
    requestsFor(node).rowOrder.set(profileKey(activeProfileIndex(node)), {});
    mutateLoras(node, (loras) => loras.splice(index, 1));
  }

  function moveLoraEntry(node, index, direction) {
    mutateLoras(node, (loras) => {
      const from = Number(index);
      const to = from + Number(direction || 0);
      if (!Number.isInteger(from) || !Number.isInteger(to) || !loras[from] || to < 0 || to >= loras.length) {
        return;
      }
      requestsFor(node).rowOrder.set(profileKey(activeProfileIndex(node)), {});
      const [entry] = loras.splice(from, 1);
      loras.splice(to, 0, entry);
    });
  }

  return {
    parseProfileData,
    writeProfileData,
    profileCount,
    selectedProfileIndex,
    activeProfileIndex,
    setProfileIndex,
    setProfileCount,
    scrollProfileBarTo,
    currentProfileContent,
    saveProfile,
    saveCurrentProfile,
    loadProfile,
    switchProfile,
    addProfile,
    deleteProfile,
    selectedProfilePayload,
    profileSaveStatus,
    invalidateProfileRequests,
    verifyProfileProvenance,
    rememberProfileTokens,
    appendProfilePayload,
    saveProfileSet,
    loadProfileSet,
    beginLoraFix,
    mutateLoras,
    addLoraEntry,
    updateLoraEntry,
    removeLoraEntry,
    moveLoraEntry,
  };
}
