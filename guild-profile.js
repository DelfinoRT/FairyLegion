(() => {
    const status = document.getElementById('guild-status');
    const dataContainer = document.getElementById('guild-data');
    const skillsStatus = document.getElementById('guild-skills-status');
    const skillsContainer = document.getElementById('guild-skills-data');
    const text = (id, value) => { document.getElementById(id).textContent = value; };
    const snapshotUrls = [
        'https://raw.githubusercontent.com/DelfinoRT/FairyLegion/main/data/guild.json',
        '/data/guild.json'
    ];
    const refreshInterval = 5 * 60 * 1000;
    let displayedSnapshot;
    let refreshing = false;

    function renderSkills(id, skills) {
        const container = document.getElementById(id);
        container.replaceChildren();
        if (!skills.length) {
            const empty = document.createElement('p');
            empty.textContent = 'No hay habilidades disponibles en esta categoría.';
            container.appendChild(empty);
            return;
        }
        for (const skill of skills) {
            const card = document.createElement('article');
            card.className = 'guild-skill';
            const title = document.createElement('h4');
            title.textContent = skill.name;
            const bonus = document.createElement('p');
            bonus.className = 'guild-skill__bonus';
            bonus.textContent = `+${skill.bonus}%`;
            const level = document.createElement('p');
            level.textContent = `Rango ${skill.tier} / ${skill.maximum}`;
            const progress = document.createElement('progress');
            progress.max = skill.maximum;
            progress.value = skill.tier;
            progress.setAttribute('aria-label', `Rango de ${skill.name}`);
            const next = document.createElement('p');
            next.className = 'guild-skill__next';
            next.textContent = skill.nextBonus === null ? 'Rango máximo' :
                `Siguiente: +${skill.nextBonus}% · Coste: ${skill.cost} · Nivel requerido: ${skill.requiredLevel}`;
            card.append(title, bonus, level, progress, next);
            container.appendChild(card);
        }
    }

    async function fetchSnapshot(url) {
        const response = await fetch(url, {
            cache: 'no-cache',
            signal: AbortSignal.timeout(4000)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const profile = await response.json();
        const updated = new Date(profile.updatedAt);
        if (typeof profile.name !== 'string' || typeof profile.description !== 'string' ||
            typeof profile.world !== 'string' || typeof profile.leader !== 'string' ||
            typeof profile.experience !== 'string' || !/^\d+$/.test(profile.experience) ||
            !['level', 'members', 'online', 'points', 'createdAt'].every(key => Number.isSafeInteger(profile[key]) && profile[key] >= 0) ||
            !profile.recruitment || typeof profile.recruitment.rank !== 'string' ||
            typeof profile.recruitment.requirements !== 'string' ||
            !['tax', 'effectiveTax', 'minimumLevel'].every(key => Number.isSafeInteger(profile.recruitment[key]) && profile.recruitment[key] >= 0) ||
            typeof profile.recruiting !== 'boolean' || !Array.isArray(profile.languages) ||
            !profile.languages.every(value => typeof value === 'string') ||
            !Array.isArray(profile.tags) || !profile.tags.every(value => typeof value === 'string') ||
            typeof profile.updatedAt !== 'string' || Number.isNaN(updated.getTime())) {
            throw new Error('La copia del perfil no es válida.');
        }

        return { profile, updated };
    }

    function renderSnapshot({ profile, updated }) {
        text('guild-name', profile.name);
        text('guild-description', profile.description);
        text('guild-world', profile.world);
        text('guild-leader', profile.leader);
        text('guild-level', profile.level);
        text('guild-experience', BigInt(profile.experience).toLocaleString('es'));
        text('guild-points', profile.points);
        text('guild-founded', new Intl.DateTimeFormat('es', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(profile.createdAt * 1000)));
        text('guild-members', profile.members.toLocaleString('es'));
        text('guild-online', profile.online.toLocaleString('es'));
        text('guild-recruiting', profile.recruiting ? 'Abierto' : 'Cerrado');
        text('guild-languages', profile.languages.join(', ') || 'No especificados');
        text('guild-tags', profile.tags.join(', ') || 'No especificados');
        text('guild-recruitment-terms', `Rango de ingreso: ${profile.recruitment.rank} · Nivel mínimo: ${profile.recruitment.minimumLevel} · Impuesto configurado: ${profile.recruitment.tax}% · Impuesto efectivo: ${profile.recruitment.effectiveTax}%`);
        text('guild-requirements', profile.recruitment.requirements || 'Sin requisitos escritos.');
        dataContainer.hidden = false;
        status.hidden = true;
        const validSkill = skill => skill && typeof skill.name === 'string' && skill.name &&
            ['tier', 'maximum', 'cost', 'requiredLevel'].every(key => Number.isSafeInteger(skill[key]) && skill[key] >= 0) &&
            skill.maximum > 0 && skill.tier <= skill.maximum && Number.isFinite(skill.bonus) && skill.bonus >= 0 &&
            (skill.nextBonus === null || (Number.isFinite(skill.nextBonus) && skill.nextBonus >= 0));
        if (!Array.isArray(profile.skills?.general) || !profile.skills.general.every(validSkill)) {
            skillsContainer.hidden = true;
            skillsStatus.hidden = false;
            skillsStatus.textContent = 'No se pudieron cargar las habilidades. Consulta el registro oficial.';
            return;
        }
        renderSkills('guild-skills-general', profile.skills.general);
        skillsContainer.hidden = false;
        skillsStatus.hidden = true;
    }

    function renderUpdatedTime(updated) {
        const updatedLabel = new Intl.DateTimeFormat('es', {
            dateStyle: 'long', timeStyle: 'short'
        }).format(updated);
        const stale = Date.now() - updated.getTime() > 24 * 60 * 60 * 1000;
        text('guild-updated', stale
            ? `Datos desactualizados. Última consulta el ${updatedLabel}. Consulta el perfil oficial para ver los datos actuales.`
            : `Copia del perfil oficial actualizada el ${updatedLabel}. Los datos no son en tiempo real.`);
    }

    async function refreshGuildProfile() {
        if (refreshing) return;
        refreshing = true;
        try {
            const results = await Promise.allSettled(snapshotUrls.map(fetchSnapshot));
            let newest = displayedSnapshot;
            for (const result of results) {
                if (result.status === 'fulfilled' && (!newest || result.value.updated > newest.updated)) {
                    newest = result.value;
                }
            }
            if (!newest) {
                status.textContent = 'No se pudo cargar la copia del gremio. Consulta el registro oficial.';
                skillsStatus.textContent = 'No se pudieron cargar las habilidades. Consulta el registro oficial.';
                return;
            }
            if (newest !== displayedSnapshot) {
                renderSnapshot(newest);
                displayedSnapshot = newest;
            }
            renderUpdatedTime(newest.updated);
        } finally {
            refreshing = false;
        }
    }

    refreshGuildProfile();
    setInterval(() => {
        if (!document.hidden) refreshGuildProfile();
    }, refreshInterval);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) refreshGuildProfile();
    });
})();
