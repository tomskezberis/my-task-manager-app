/**
 * UI text in English and Latvian.
 *
 * - `{name}` placeholders are filled from `vars`.
 * - `singular|plural` picks a form from `vars.count` using Intl.PluralRules, so Latvian
 *   21 uzdevums / 22 uzdevumi follow Latvian rules (0, 10–20 use the plural form).
 * - Only interface text lives here. Task titles, descriptions, names, project names and
 *   custom section names are user data and are never translated.
 */
export type Language = 'en' | 'lv'

export const LANGUAGES: Language[] = ['en', 'lv']

const en = {
  // App shell
  'app.loading': 'Loading board {board}…',
  'app.loadError': "Couldn't load this board",
  'app.tryAgain': 'Try again',
  'app.projectNote': 'Showing tasks in {project}. Tasks you add here join {project} and still appear in My Tasks.',
  'app.sortNote.dueDate': 'Sorted by due date. Switch Sort to Manual to drag tasks.',
  'app.sortNote.title': 'Sorted by title. Switch Sort to Manual to drag tasks.',

  // Common
  'common.delete': 'Delete',
  'common.cancel': 'Cancel',
  'common.close': 'Close',
  'common.closeEsc': 'Close (Esc)',
  'common.dismiss': 'Dismiss',
  'common.rename': 'Rename',

  // Header
  'header.myTasks': 'My Tasks',
  'header.new': '{count} new|{count} new',
  'header.board': 'Board',
  'header.projectOnBoard': 'Project on board',
  'realtime.connected': 'Live: changes from others appear automatically',
  'realtime.connecting': 'Connecting to live updates…',
  'realtime.disconnected': 'Live updates paused. Reconnecting…',
  'header.openSidebar': 'Open sidebar',
  'header.whoAreYou': 'Who are you?',
  'header.simulate': 'Simulate assigned task',
  'header.customize': 'Customize',
  'header.customizeTitle': 'Automation rules',
  'header.view': 'View',
  'header.list': 'List',
  'header.board.view': 'Board',
  'header.showCompleted': 'Show completed',
  'header.sort': 'Sort',
  'header.sort.manual': 'Manual',
  'header.sort.dueDate': 'Due date',
  'header.sort.title': 'Title',
  'header.syncError': "Couldn't save a change, so the board was reloaded. {error}",

  // Save errors (shown in the header banner)
  'sync.failed': '{action} failed: {message}',
  'sync.restoreIntake': 'Restoring Recently assigned',
  'sync.addSection': 'Adding a section',
  'sync.renameSection': 'Renaming a section',
  'sync.moveOutOfDeleted': 'Moving tasks out of a deleted section',
  'sync.deleteSection': 'Deleting a section',
  'sync.reorderSections': 'Reordering sections',
  'sync.collapseSection': 'Collapsing a section',
  'sync.addTask': 'Adding a task',
  'sync.updateTask': 'Updating a task',
  'sync.deleteTask': 'Deleting a task',
  'sync.moveTask': 'Moving a task',
  'sync.addAssigned': 'Adding an assigned task',
  'sync.addRule': 'Adding a rule',
  'sync.updateRule': 'Updating a rule',
  'sync.deleteRule': 'Deleting a rule',
  'sync.applyRules': 'Applying automation rules',
  'sync.createProject': 'Creating a project',
  'sync.untagProject': 'Removing a project from tasks',
  'sync.deleteProject': 'Deleting a project',
  'sync.reload': 'Reloading the board',

  // Sidebar
  'sidebar.label': 'Workspace',
  'sidebar.workspace': 'Workspace',
  'sidebar.collapse': 'Collapse sidebar',
  'sidebar.projects': 'Projects',
  'sidebar.newProject': 'New project',
  'sidebar.projectPlaceholder': 'Project name, then Enter',
  'sidebar.projectName': 'New project name',
  'sidebar.empty': 'Projects group tasks you share. Add one here, or tag a task with a project.',
  'sidebar.deleteProject': 'Delete project',
  'sidebar.deleteProjectNamed': 'Delete project {name}',
  'sidebar.confirmDelete': 'Delete {name}?',
  'sidebar.noTasksUse': 'No tasks use it.',
  'sidebar.untagCount':
    'Its tag is removed from {count} task; the task is kept.|Its tag is removed from {count} tasks; the tasks are kept.',
  'sidebar.preferences': 'Preferences',

  // Language
  'language.label': 'Language',
  'language.en': 'English',
  'language.lv': 'Latviešu',
  'language.hint': 'Interface language. Task names and other text you type stay as written.',

  // Sections
  'section.recentlyAssigned': 'Recently assigned',
  'section.locked': 'Locked section',
  'section.name': 'Section name',
  'section.expand': 'Expand {name}',
  'section.collapse': 'Collapse {name}',
  'section.renameNamed': 'Rename {name}',
  'section.deleteNamed': 'Delete {name}',
  'section.confirmDelete': 'Delete this section? Its tasks move to another section.',
  'section.addTask': 'Add task',
  'section.taskPlaceholder': 'Task name, then Enter',
  'section.newTaskName': 'New task name',
  'section.addSection': 'Add section',
  'section.sectionPlaceholder': 'Section name, then Enter',
  'section.newSectionName': 'New section name',
  'section.noTasks': 'No tasks yet.',
  'section.intakeEmpty': 'Tasks assigned to you will show up here.',

  // Tasks
  'task.unread': 'Unread',
  'task.markComplete': 'Mark complete',
  'task.markIncomplete': 'Mark incomplete',
  'task.private': 'Private',
  'task.from': 'From {name}',
  'task.assignedTo': 'Assigned to {name}',
  'date.today': 'Today',
  'date.tomorrow': 'Tomorrow',
  'date.yesterday': 'Yesterday',
  'date.short': 'MMM d',
  'date.long': 'MMM d, yyyy',

  // Task drawer
  'drawer.completed': 'Completed',
  'drawer.confirmDelete': 'Delete this task for everyone?',
  'drawer.deleteTask': 'Delete task',
  'drawer.privateTitle': 'Private to you.',
  'drawer.privateBody': "This task isn't in any project, so it only appears in My Tasks. Add a project to share it.",
  'drawer.sharedTitle': 'Shared via {projects}.',
  'drawer.sharedBody': 'Anyone working in this project can see it.|Anyone working in these projects can see it.',
  'drawer.title': 'Task title',
  'drawer.assignedBy': 'Assigned by {name}',
  'drawer.assignee': 'Assignee',
  'drawer.unassigned': 'Unassigned',
  'drawer.dueDate': 'Due date',
  'drawer.clearDue': 'Clear due date',
  'drawer.section': 'Section',
  'drawer.projects': 'Projects',
  'drawer.removeProject': 'Remove {name}',
  'drawer.addProject': 'Add a project',
  'drawer.addAnother': 'Add another',
  'drawer.addProjectButton': 'Add project',
  'drawer.description': 'Description',
  'drawer.descriptionPlaceholder': 'Add more detail…',

  // Rules
  'rules.title': 'Rules',
  'rules.onCount': '{on} of {total} on',
  'rules.intro':
    'Rules run from top to bottom and the first matching rule wins. They run when the board loads and whenever a task changes. Unread tasks in Recently assigned wait until someone opens them.',
  'rules.runNow': 'Run rules now',
  'rules.feedback.none': 'Done. Every task already matches your rules.',
  'rules.feedback.done': 'Done: {summary}.',
  'rules.feedback.moved': 'moved {count} task|moved {count} tasks',
  'rules.feedback.completed': 'completed {count} task|completed {count} tasks',
  'rules.feedback.and': ' and ',
  'rules.empty': 'No rules yet. Add one below.',
  'rules.then': 'then',
  'rules.brokenTarget': 'The target section was deleted, so this rule does nothing.',
  'rules.turnOn': 'Turn on {name}',
  'rules.turnOff': 'Turn off {name}',
  'rules.deleteNamed': 'Delete {name}',
  'rules.deleteRule': 'Delete rule',
  'rules.confirmDelete': 'Delete this rule for everyone on the board?',
  'rules.newRule': 'New rule',
  'rules.when': 'When',
  'rules.thenLabel': 'Then',
  'rules.name': 'Name',
  'rules.days': 'days',
  'rules.daysLabel': 'Number of days',
  'rules.invalidCombo': "A completed task can't be marked complete. Pick a section instead.",
  'rules.invalidDays': 'Enter a whole number of days from 1 to 365.',
  'rules.add': 'Add rule',
  'rules.added': 'Added "{name}". It\'s on and has been applied.',
  'rules.autoName': '{condition} → {action}',
  'rules.trigger.due_today': 'Due date is today',
  'rules.trigger.due_within_days': 'Due within the next N days',
  'rules.trigger.overdue': 'Task is overdue',
  'rules.trigger.is_completed': 'Task is completed',
  'rules.cond.due_today': 'When due date is today',
  'rules.cond.overdue': 'When task is overdue',
  'rules.cond.due_within_days': 'When due in the next {count} day|When due in the next {count} days',
  'rules.cond.has_project': 'When task is in project "{project}"',
  'rules.cond.is_completed': 'When task is completed',
  'rules.action.move': 'Move to {section}',
  'rules.action.moveDeleted': 'Move to a deleted section',
  'rules.action.complete': 'Mark complete',

  // Preferences
  'prefs.title': 'Preferences',
  'prefs.appearance': 'Appearance',
  'prefs.appearanceHint': 'Saved on this device only. Other people on the board keep their own setting.',
  'prefs.light': 'Light',
  'prefs.lightHint': 'Bright background',
  'prefs.dark': 'Dark',
  'prefs.darkHint': 'Easier on the eyes in low light',
  'prefs.system': 'System',
  'prefs.systemHint': 'Match this device',

  // Drag and drop (screen reader)
  'dnd.sortable': 'sortable task',
  'dnd.instructions':
    'To pick up a task, press Space. Use the arrow keys to move it, Space or Enter to drop it, and Escape to cancel.',
  'dnd.start': 'Picked up task {title}.',
  'dnd.over': 'Task {title} is over {target}.',
  'dnd.end': 'Dropped task {title}.',
  'dnd.cancel': 'Moving task {title} was cancelled.',
  // User guide
  'guide.title': 'User guide',
  'guide.jump': 'Jump to section',
  'guide.expandAll': 'Expand all',
  'guide.collapseAll': 'Collapse all',
  'guide.key': 'Key',
  'guide.action': 'What it does',
}

export type TranslationKey = keyof typeof en
export type Vars = Record<string, string | number>

const lv: Record<TranslationKey, string> = {
  'app.loading': 'Ielādē tāfeli {board}…',
  'app.loadError': 'Neizdevās ielādēt šo tāfeli',
  'app.tryAgain': 'Mēģināt vēlreiz',
  'app.projectNote':
    'Rāda projekta {project} uzdevumus. Šeit pievienotie uzdevumi tiek iekļauti projektā {project} un ir redzami arī sadaļā “Mani uzdevumi”.',
  'app.sortNote.dueDate': 'Kārtots pēc termiņa. Lai vilktu uzdevumus, izvēlieties kārtošanu “Manuāli”.',
  'app.sortNote.title': 'Kārtots pēc nosaukuma. Lai vilktu uzdevumus, izvēlieties kārtošanu “Manuāli”.',

  'common.delete': 'Dzēst',
  'common.cancel': 'Atcelt',
  'common.close': 'Aizvērt',
  'common.closeEsc': 'Aizvērt (Esc)',
  'common.dismiss': 'Aizvērt',
  'common.rename': 'Pārdēvēt',

  'header.myTasks': 'Mani uzdevumi',
  'header.new': '{count} jauns|{count} jauni',
  'header.board': 'Tāfele',
  'header.projectOnBoard': 'Projekts tāfelē',
  'realtime.connected': 'Tiešsaistē: citu izmaiņas parādās automātiski',
  'realtime.connecting': 'Savienojas ar reāllaika atjauninājumiem…',
  'realtime.disconnected': 'Reāllaika atjauninājumi apturēti. Atjauno savienojumu…',
  'header.openSidebar': 'Atvērt sānjoslu',
  'header.whoAreYou': 'Kas jūs esat?',
  'header.simulate': 'Simulēt piešķiršanu',
  'header.customize': 'Pielāgot',
  'header.customizeTitle': 'Automatizācijas noteikumi',
  'header.view': 'Skats',
  'header.list': 'Saraksts',
  'header.board.view': 'Tāfele',
  'header.showCompleted': 'Rādīt pabeigtos',
  'header.sort': 'Kārtot',
  'header.sort.manual': 'Manuāli',
  'header.sort.dueDate': 'Pēc termiņa',
  'header.sort.title': 'Pēc nosaukuma',
  'header.syncError': 'Neizdevās saglabāt izmaiņas, tāpēc tāfele tika ielādēta no jauna. {error}',

  'sync.failed': '{action} neizdevās: {message}',
  'sync.restoreIntake': 'Sadaļas “Nesen piešķirtie” atjaunošana',
  'sync.addSection': 'Sadaļas pievienošana',
  'sync.renameSection': 'Sadaļas pārdēvēšana',
  'sync.moveOutOfDeleted': 'Uzdevumu pārvietošana no dzēstās sadaļas',
  'sync.deleteSection': 'Sadaļas dzēšana',
  'sync.reorderSections': 'Sadaļu secības maiņa',
  'sync.collapseSection': 'Sadaļas sakļaušana',
  'sync.addTask': 'Uzdevuma pievienošana',
  'sync.updateTask': 'Uzdevuma atjaunināšana',
  'sync.deleteTask': 'Uzdevuma dzēšana',
  'sync.moveTask': 'Uzdevuma pārvietošana',
  'sync.addAssigned': 'Piešķirtā uzdevuma pievienošana',
  'sync.addRule': 'Noteikuma pievienošana',
  'sync.updateRule': 'Noteikuma atjaunināšana',
  'sync.deleteRule': 'Noteikuma dzēšana',
  'sync.applyRules': 'Automatizācijas noteikumu piemērošana',
  'sync.createProject': 'Projekta izveide',
  'sync.untagProject': 'Projekta noņemšana no uzdevumiem',
  'sync.deleteProject': 'Projekta dzēšana',
  'sync.reload': 'Tāfeles atkārtota ielāde',

  'sidebar.label': 'Darba vieta',
  'sidebar.workspace': 'Darba vieta',
  'sidebar.collapse': 'Sakļaut sānjoslu',
  'sidebar.projects': 'Projekti',
  'sidebar.newProject': 'Jauns projekts',
  'sidebar.projectPlaceholder': 'Projekta nosaukums, tad Enter',
  'sidebar.projectName': 'Jaunā projekta nosaukums',
  'sidebar.empty':
    'Projekti apvieno kopīgos uzdevumus. Pievienojiet projektu šeit vai piešķiriet uzdevumam projektu.',
  'sidebar.deleteProject': 'Dzēst projektu',
  'sidebar.deleteProjectNamed': 'Dzēst projektu {name}',
  'sidebar.confirmDelete': 'Dzēst {name}?',
  'sidebar.noTasksUse': 'To neizmanto neviens uzdevums.',
  'sidebar.untagCount':
    'Projekts tiks noņemts no {count} uzdevuma; pats uzdevums saglabāsies.|Projekts tiks noņemts no {count} uzdevumiem; paši uzdevumi saglabāsies.',
  'sidebar.preferences': 'Iestatījumi',

  'language.label': 'Valoda',
  'language.en': 'English',
  'language.lv': 'Latviešu',
  'language.hint': 'Saskarnes valoda. Uzdevumu nosaukumi un cits jūsu ievadītais teksts netiek tulkots.',

  'section.recentlyAssigned': 'Nesen piešķirtie',
  'section.locked': 'Bloķēta sadaļa',
  'section.name': 'Sadaļas nosaukums',
  'section.expand': 'Izvērst {name}',
  'section.collapse': 'Sakļaut {name}',
  'section.renameNamed': 'Pārdēvēt {name}',
  'section.deleteNamed': 'Dzēst {name}',
  'section.confirmDelete': 'Dzēst šo sadaļu? Tās uzdevumi tiks pārvietoti uz citu sadaļu.',
  'section.addTask': 'Pievienot uzdevumu',
  'section.taskPlaceholder': 'Uzdevuma nosaukums, tad Enter',
  'section.newTaskName': 'Jaunā uzdevuma nosaukums',
  'section.addSection': 'Pievienot sadaļu',
  'section.sectionPlaceholder': 'Sadaļas nosaukums, tad Enter',
  'section.newSectionName': 'Jaunās sadaļas nosaukums',
  'section.noTasks': 'Vēl nav uzdevumu.',
  'section.intakeEmpty': 'Šeit parādīsies jums piešķirtie uzdevumi.',

  'task.unread': 'Nelasīts',
  'task.markComplete': 'Atzīmēt kā pabeigtu',
  'task.markIncomplete': 'Atzīmēt kā nepabeigtu',
  'task.private': 'Privāts',
  'task.from': 'Piešķīra: {name}',
  'task.assignedTo': 'Atbildīgais: {name}',
  'date.today': 'Šodien',
  'date.tomorrow': 'Rīt',
  'date.yesterday': 'Vakar',
  'date.short': 'd. MMM',
  'date.long': 'd. MMM yyyy',

  'drawer.completed': 'Pabeigts',
  'drawer.confirmDelete': 'Dzēst šo uzdevumu visiem?',
  'drawer.deleteTask': 'Dzēst uzdevumu',
  'drawer.privateTitle': 'Privāts.',
  'drawer.privateBody':
    'Šis uzdevums nav nevienā projektā, tāpēc tas redzams tikai sadaļā “Mani uzdevumi”. Pievienojiet projektu, lai to kopīgotu.',
  'drawer.sharedTitle': 'Kopīgots projektos: {projects}.',
  'drawer.sharedBody': 'To redz visi, kas strādā šajā projektā.|To redz visi, kas strādā šajos projektos.',
  'drawer.title': 'Uzdevuma nosaukums',
  'drawer.assignedBy': 'Piešķīra: {name}',
  'drawer.assignee': 'Atbildīgais',
  'drawer.unassigned': 'Nav piešķirts',
  'drawer.dueDate': 'Termiņš',
  'drawer.clearDue': 'Notīrīt termiņu',
  'drawer.section': 'Sadaļa',
  'drawer.projects': 'Projekti',
  'drawer.removeProject': 'Noņemt {name}',
  'drawer.addProject': 'Pievienot projektu',
  'drawer.addAnother': 'Pievienot vēl',
  'drawer.addProjectButton': 'Pievienot projektu',
  'drawer.description': 'Apraksts',
  'drawer.descriptionPlaceholder': 'Pievienojiet sīkāku informāciju…',

  'rules.title': 'Noteikumi',
  'rules.onCount': 'ieslēgti {on} no {total}',
  'rules.intro':
    'Noteikumi tiek pārbaudīti no augšas uz leju, un darbojas pirmais atbilstošais. Tie darbojas, ielādējot tāfeli un ikreiz, kad mainās kāds uzdevums. Nelasītie uzdevumi sadaļā “Nesen piešķirtie” gaida, līdz kāds tos atver.',
  'rules.runNow': 'Palaist noteikumus',
  'rules.feedback.none': 'Gatavs. Visi uzdevumi jau atbilst noteikumiem.',
  'rules.feedback.done': 'Gatavs: {summary}.',
  'rules.feedback.moved': 'pārvietots {count} uzdevums|pārvietoti {count} uzdevumi',
  'rules.feedback.completed': 'pabeigts {count} uzdevums|pabeigti {count} uzdevumi',
  'rules.feedback.and': ' un ',
  'rules.empty': 'Vēl nav noteikumu. Pievienojiet tālāk.',
  'rules.then': 'tad',
  'rules.brokenTarget': 'Mērķa sadaļa ir dzēsta, tāpēc šis noteikums neko nedara.',
  'rules.turnOn': 'Ieslēgt: {name}',
  'rules.turnOff': 'Izslēgt: {name}',
  'rules.deleteNamed': 'Dzēst: {name}',
  'rules.deleteRule': 'Dzēst noteikumu',
  'rules.confirmDelete': 'Dzēst šo noteikumu visiem tāfeles lietotājiem?',
  'rules.newRule': 'Jauns noteikums',
  'rules.when': 'Kad',
  'rules.thenLabel': 'Tad',
  'rules.name': 'Nosaukums',
  'rules.days': 'dienas',
  'rules.daysLabel': 'Dienu skaits',
  'rules.invalidCombo': 'Pabeigtu uzdevumu nevar atzīmēt kā pabeigtu. Izvēlieties sadaļu.',
  'rules.invalidDays': 'Ievadiet veselu dienu skaitu no 1 līdz 365.',
  'rules.add': 'Pievienot noteikumu',
  'rules.added': 'Pievienots “{name}”. Tas ir ieslēgts un jau piemērots.',
  'rules.autoName': '{condition} → {action}',
  'rules.trigger.due_today': 'Termiņš ir šodien',
  'rules.trigger.due_within_days': 'Termiņš nākamo N dienu laikā',
  'rules.trigger.overdue': 'Uzdevums ir nokavēts',
  'rules.trigger.is_completed': 'Uzdevums ir pabeigts',
  'rules.cond.due_today': 'Kad termiņš ir šodien',
  'rules.cond.overdue': 'Kad uzdevums ir nokavēts',
  'rules.cond.due_within_days':
    'Kad termiņš ir nākamās {count} dienas laikā|Kad termiņš ir nākamo {count} dienu laikā',
  'rules.cond.has_project': 'Kad uzdevums ir projektā “{project}”',
  'rules.cond.is_completed': 'Kad uzdevums ir pabeigts',
  'rules.action.move': 'Pārvietot uz {section}',
  'rules.action.moveDeleted': 'Pārvietot uz dzēstu sadaļu',
  'rules.action.complete': 'Atzīmēt kā pabeigtu',

  'prefs.title': 'Iestatījumi',
  'prefs.appearance': 'Izskats',
  'prefs.appearanceHint': 'Saglabāts tikai šajā ierīcē. Citiem tāfeles lietotājiem ir savi iestatījumi.',
  'prefs.light': 'Gaišs',
  'prefs.lightHint': 'Gaišs fons',
  'prefs.dark': 'Tumšs',
  'prefs.darkHint': 'Saudzīgāks acīm vājā apgaismojumā',
  'prefs.system': 'Sistēmas',
  'prefs.systemHint': 'Kā šajā ierīcē',

  'dnd.sortable': 'pārvietojams uzdevums',
  'dnd.instructions':
    'Lai paņemtu uzdevumu, nospiediet atstarpes taustiņu. Pārvietojiet ar bultiņām, nometiet ar atstarpi vai Enter, atceliet ar Escape.',
  'dnd.start': 'Paņemts uzdevums {title}.',
  'dnd.over': 'Uzdevums {title} atrodas virs {target}.',
  'dnd.end': 'Uzdevums {title} nomests.',
  'dnd.cancel': 'Uzdevuma {title} pārvietošana atcelta.',
  'guide.title': 'Lietotāja ceļvedis',
  'guide.jump': 'Pāriet uz sadaļu',
  'guide.expandAll': 'Izvērst visu',
  'guide.collapseAll': 'Sakļaut visu',
  'guide.key': 'Taustiņš',
  'guide.action': 'Ko tas dara',
}

const translations: Record<Language, Record<TranslationKey, string>> = { en, lv }

const pluralRules: Record<Language, Intl.PluralRules> = {
  en: new Intl.PluralRules('en'),
  lv: new Intl.PluralRules('lv'),
}

export type Translate = (key: TranslationKey, vars?: Vars) => string

export function translate(language: Language, key: TranslationKey, vars?: Vars): string {
  let text = translations[language][key] ?? en[key]
  if (text.includes('|')) {
    const [one, other] = text.split('|')
    const count = typeof vars?.count === 'number' ? vars.count : NaN
    text = pluralRules[language].select(count) === 'one' ? one : other
  }
  return vars ? text.replace(/\{(\w+)\}/g, (match, name: string) => String(vars[name] ?? match)) : text
}

export const makeTranslate =
  (language: Language): Translate =>
  (key, vars) =>
    translate(language, key, vars)

/** Display name for a section. The locked intake section is translated; other names are user data. */
export function sectionLabel(section: { name: string; is_locked: boolean }, t: Translate): string {
  return section.is_locked ? t('section.recentlyAssigned') : section.name
}
