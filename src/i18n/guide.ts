import type { Language } from './translations'

/**
 * User guide content, in English and Latvian.
 *
 * Inline markup in points:
 *   **text**  → bold (button and menu names, as they appear in the app)
 *   [[Key]]   → keyboard key
 *
 * Keep this in step with the app: when a button label or behaviour changes, update both languages.
 */
export type GuideSectionId =
  | 'quickStart'
  | 'views'
  | 'dragging'
  | 'sharing'
  | 'details'
  | 'rules'
  | 'appearance'
  | 'shortcuts'

export interface GuideSection {
  id: GuideSectionId
  title: string
  points: string[]
}

export interface GuideShortcut {
  keys: string[]
  action: string
}

export interface GuideContent {
  intro: string
  sections: GuideSection[]
  shortcuts: GuideShortcut[]
}

const en: GuideContent = {
  intro:
    'Everything this task manager can do, in short bullet points. Open a section to read it, or jump straight to one with the buttons above.',
  sections: [
    {
      id: 'quickStart',
      title: 'Quick start',
      points: [
        'Type your name in **Who are you?** at the top. New tasks you add are assigned to that name. It stays in this browser only.',
        'To add a task, click **Add task** under any section, type a name and press [[Enter]]. The box stays open so you can add several in a row; press [[Escape]] when you are done.',
        'Click a task (or focus it and press [[Enter]]) to open its details on the right.',
        'Click the round checkbox to mark a task complete. Completed tasks are hidden unless **Show completed** is ticked.',
        'Tasks assigned to you by someone else arrive in **Recently assigned** with a blue dot, and the header shows how many are new. Opening or completing the task clears the dot.',
        '**Simulate assigned task** adds a sample assigned task, so you can try this out.',
      ],
    },
    {
      id: 'views',
      title: 'Views & organisation',
      points: [
        'The left sidebar switches between **My Tasks** (everything) and a single project. The number next to each shows its open tasks.',
        'Hide the sidebar with the panel button at its top; bring it back with the panel button in the header.',
        '**List** shows sections stacked top to bottom; **Board** shows the same sections as columns side by side. Both show the same tasks.',
        'In List view, click the arrow next to a section name to collapse or expand it. This is saved on the board, so everyone sees the same.',
        'Add a section with **Add section** at the end of the list or board.',
        'To rename a section, hover over its name and click the pencil, or double-click the name. Press [[Enter]] to save or [[Escape]] to cancel.',
        'To delete a section, hover over it and click the bin, then confirm. Its tasks are not deleted; they move to another section.',
        '**Recently assigned** is locked (it shows a padlock): it can’t be renamed or deleted, because assigned tasks always land there.',
      ],
    },
    {
      id: 'dragging',
      title: 'Dragging & sorting',
      points: [
        'Drag a task to reorder it, or drop it into another section or column. This works in both List and Board view, and in project views.',
        'Dragging works only when **Sort** is set to **Manual**. Sorting by **Due date** or **Title** only changes how the list looks, so dragging is switched off and a note explains why. Switch back to **Manual** to drag again.',
        'With the keyboard: focus a task with [[Tab]], press [[Space]] to pick it up, use the arrow keys to move it, and press [[Space]] again to drop it. [[Escape]] cancels.',
        'Empty and collapsed sections accept dropped tasks too.',
      ],
    },
    {
      id: 'sharing',
      title: 'Private vs. shared tasks',
      points: [
        'A task with no project shows a **Private** badge. It appears only in **My Tasks**.',
        'Add one or more projects to a task (in its details) to share it. The same single task then appears in each of those projects and in **My Tasks**; nothing is copied.',
        'When you add a task while a project is open in the sidebar, it is linked to that project automatically.',
        'Create an empty project with **New project** in the sidebar.',
        'To rename a project, hover over it in the sidebar and click the pencil, or double-click its name. Press [[Enter]] to save or [[Escape]] to cancel. The new name appears on all its tasks.',
        'To delete a project, hover over it in the sidebar, click the bin and confirm. Its tasks are kept; only the project label is removed from them. Removing a project from a single task works the same way.',
      ],
    },
    {
      id: 'details',
      title: 'Task details & dates',
      points: [
        'The details panel shows whether the task is private or which projects share it.',
        'Edit the title, assignee and description directly. Changes save when you press [[Enter]] or click elsewhere.',
        'Pick a due date with the date field. Click the **X** next to it to remove the date.',
        'Due dates show as **Today** (green), **Tomorrow**, **Yesterday** or a date. Overdue dates are red.',
        'Under **Repeats**, choose **Daily**, **Weekly** (tick the days), **Monthly** (a date, the last day, or a weekday such as the last Wednesday), **Yearly** or **Periodically** (a number of days after you complete it). Weekly and monthly can also skip, for example every 3 months. Repeating tasks show a small loop next to the date.',
        'Completing a repeating task adds the next one with its new due date and the same details. Missed dates are skipped. If you completed it by mistake, tick **Show completed** and mark it incomplete: the next one is removed again, unless someone has already changed it.',
        'To stop a task repeating, choose **Doesn’t repeat**, remove its due date or delete the task.',
        'Change **Section** to move the task to the end of another section.',
        'Under **Projects**, type a name and press [[Enter]] to add it; click the × on a project to remove it.',
        'Use the button at the top to mark the task complete or not.',
        'To delete the task, click the bin at the top and confirm. This deletes it for everyone on the board.',
        'Close the panel with the X, by clicking outside it, or with [[Escape]].',
      ],
    },
    {
      id: 'rules',
      title: 'Automation rules',
      points: [
        'Click **Customize** in the header to see and manage rules. A rule says: when something is true about a task, then do something.',
        'Triggers: **Due date is today**, **Due within the next N days** (you choose N), **Task is overdue**, and **Task is completed**.',
        'Actions: move the task to a section, or mark it complete.',
        'Rules are checked from top to bottom and the **first matching rule wins**. New rules are added at the bottom.',
        'Rules run when the board loads and whenever a task changes. Moving a task by hand doesn’t run them.',
        'Unread tasks in **Recently assigned** are left alone until someone opens them, so new assignments are always seen first.',
        'Only the **Task is completed** trigger affects completed tasks.',
        'Use the switch to turn a rule off without deleting it, or the bin to delete it.',
        '**Run rules now** applies all rules to the whole board straight away and tells you how many tasks moved or were completed.',
      ],
    },
    {
      id: 'appearance',
      title: 'Appearance & sharing',
      points: [
        'Open **Preferences** at the bottom of the sidebar to choose **Light**, **Dark** or **System** (follows your device).',
        'Switch the language with **EN / LV** next to Preferences.',
        'Theme and language are saved in this browser only; teammates keep their own choices.',
        'There are no accounts. The board is chosen by the link: adding `?board=team-name` to the address opens a separate board. Without it you get the default board.',
        'Anyone with the exact board link can see and change everything on it, so don’t store passwords or other sensitive information here.',
      ],
    },
    {
      id: 'shortcuts',
      title: 'Keyboard shortcuts',
      points: [],
    },
  ],
  shortcuts: [
    { keys: ['Enter'], action: 'Add the task or section you typed; save a title or name; open the focused task' },
    { keys: ['Escape'], action: 'Cancel typing; close the open panel; cancel a drag' },
    { keys: ['Tab'], action: 'Move between tasks and controls' },
    { keys: ['Space'], action: 'Pick up or drop the focused task (Sort: Manual)' },
    { keys: ['↑', '↓', '←', '→'], action: 'Move a picked-up task' },
  ],
}

const lv: GuideContent = {
  intro:
    'Viss, ko šis uzdevumu pārvaldnieks prot, īsos punktos. Atveriet sadaļu, lai to izlasītu, vai pārejiet uz to ar pogām augšā.',
  sections: [
    {
      id: 'quickStart',
      title: 'Ātrais sākums',
      points: [
        'Ierakstiet savu vārdu laukā **Kas jūs esat?** augšā. Jūsu pievienotie uzdevumi tiks piešķirti šim vārdam. Tas saglabājas tikai šajā pārlūkā.',
        'Lai pievienotu uzdevumu, zem jebkuras sadaļas noklikšķiniet **Pievienot uzdevumu**, ierakstiet nosaukumu un nospiediet [[Enter]]. Lauks paliek atvērts, lai varētu pievienot vairākus pēc kārtas; kad pabeidzat, nospiediet [[Escape]].',
        'Noklikšķiniet uz uzdevuma (vai fokusējiet to un nospiediet [[Enter]]), lai labajā pusē atvērtu tā informāciju.',
        'Noklikšķiniet uz apaļās izvēles rūtiņas, lai atzīmētu uzdevumu kā pabeigtu. Pabeigtie uzdevumi ir paslēpti, ja nav atzīmēts **Rādīt pabeigtos**.',
        'Citu piešķirtie uzdevumi nonāk sadaļā **Nesen piešķirtie** ar zilu punktu, un galvenē redzams, cik ir jaunu. Atverot vai pabeidzot uzdevumu, punkts pazūd.',
        '**Simulēt piešķiršanu** pievieno parauga uzdevumu, lai to varētu izmēģināt.',
      ],
    },
    {
      id: 'views',
      title: 'Skati un kārtība',
      points: [
        'Kreisajā sānjoslā var pārslēgties starp **Mani uzdevumi** (viss) un atsevišķu projektu. Skaitlis blakus rāda atvērtos uzdevumus.',
        'Sānjoslu var paslēpt ar paneļa pogu tās augšā un atkal atvērt ar paneļa pogu galvenē.',
        '**Saraksts** rāda sadaļas vienu zem otras; **Tāfele** rāda tās pašas sadaļas kā kolonnas blakus. Abos ir tie paši uzdevumi.',
        'Saraksta skatā noklikšķiniet uz bultiņas pie sadaļas nosaukuma, lai to sakļautu vai izvērstu. Tas tiek saglabāts tāfelē, tāpēc visi redz to pašu.',
        'Jaunu sadaļu pievieno ar **Pievienot sadaļu** saraksta vai tāfeles beigās.',
        'Lai pārdēvētu sadaļu, novietojiet peli virs nosaukuma un noklikšķiniet uz zīmuļa vai veiciet dubultklikšķi uz nosaukuma. [[Enter]] saglabā, [[Escape]] atceļ.',
        'Lai dzēstu sadaļu, novietojiet peli virs tās, noklikšķiniet uz miskastes un apstipriniet. Tās uzdevumi netiek dzēsti; tie tiek pārvietoti uz citu sadaļu.',
        '**Nesen piešķirtie** ir bloķēta sadaļa (ar slēdzeni): to nevar pārdēvēt vai dzēst, jo piešķirtie uzdevumi vienmēr nonāk tur.',
      ],
    },
    {
      id: 'dragging',
      title: 'Vilkšana un kārtošana',
      points: [
        'Velciet uzdevumu, lai mainītu secību, vai nometiet to citā sadaļā vai kolonnā. Tas darbojas gan sarakstā, gan tāfelē, arī projektu skatos.',
        'Vilkt var tikai tad, ja **Kārtot** ir iestatīts uz **Manuāli**. Kārtošana **Pēc termiņa** vai **Pēc nosaukuma** maina tikai attēlojumu, tāpēc vilkšana ir izslēgta, un to paskaidro piezīme. Izvēlieties **Manuāli**, lai vilktu atkal.',
        'Ar tastatūru: fokusējiet uzdevumu ar [[Tab]], nospiediet [[Space]], lai to paņemtu, pārvietojiet ar bultiņām un nometiet, vēlreiz nospiežot [[Space]]. [[Escape]] atceļ.',
        'Uzdevumus var nomest arī tukšās un sakļautās sadaļās.',
      ],
    },
    {
      id: 'sharing',
      title: 'Privāti un kopīgoti uzdevumi',
      points: [
        'Uzdevumam bez projekta ir zīme **Privāts**. Tas redzams tikai sadaļā **Mani uzdevumi**.',
        'Pievienojiet uzdevumam vienu vai vairākus projektus (tā informācijā), lai to kopīgotu. Tas pats uzdevums tad parādās katrā no šiem projektiem un sadaļā **Mani uzdevumi**; nekas netiek kopēts.',
        'Ja pievienojat uzdevumu, kamēr sānjoslā atvērts projekts, tas automātiski tiek piesaistīts šim projektam.',
        'Tukšu projektu izveido ar **Jauns projekts** sānjoslā.',
        'Lai pārdēvētu projektu, novietojiet peli virs tā sānjoslā un noklikšķiniet uz zīmuļa vai veiciet dubultklikšķi uz nosaukuma. [[Enter]] saglabā, [[Escape]] atceļ. Jaunais nosaukums parādās visos tā uzdevumos.',
        'Lai dzēstu projektu, novietojiet peli virs tā sānjoslā, noklikšķiniet uz miskastes un apstipriniet. Uzdevumi saglabājas; no tiem tiek noņemts tikai projekts. Projekta noņemšana no viena uzdevuma darbojas tāpat.',
      ],
    },
    {
      id: 'details',
      title: 'Uzdevuma informācija un termiņi',
      points: [
        'Informācijas panelī redzams, vai uzdevums ir privāts vai kuri projekti to kopīgo.',
        'Nosaukumu, atbildīgo un aprakstu var labot uzreiz. Izmaiņas saglabājas, nospiežot [[Enter]] vai noklikšķinot citur.',
        'Termiņu izvēlas datuma laukā. Noklikšķiniet uz **X** blakus, lai termiņu noņemtu.',
        'Termiņi tiek rādīti kā **Šodien** (zaļā krāsā), **Rīt**, **Vakar** vai datums. Nokavētie termiņi ir sarkani.',
        'Laukā **Atkārtojas** izvēlieties **Katru dienu**, **Pa nedēļām** (atzīmējiet dienas), **Pa mēnešiem** (datums, pēdējā diena vai nedēļas diena, piemēram, pēdējā trešdiena), **Katru gadu** vai **Periodiski** (dienu skaits pēc pabeigšanas). Nedēļas un mēnešus var arī izlaist, piemēram, ik pēc 3 mēnešiem. Pie atkārtota uzdevuma termiņa ir maza cilpas ikona.',
        'Pabeidzot uzdevumu, kas atkārtojas, tiek pievienots nākamais ar jaunu termiņu un to pašu informāciju. Nokavētie datumi tiek izlaisti. Ja pabeidzāt kļūdas pēc, atzīmējiet **Rādīt pabeigtos** un atzīmējiet uzdevumu kā nepabeigtu: nākamais tiks noņemts, ja vien kāds to jau nav mainījis.',
        'Lai uzdevums vairs neatkārtotos, izvēlieties **Neatkārtojas**, noņemiet termiņu vai dzēsiet uzdevumu.',
        'Mainiet **Sadaļa**, lai pārvietotu uzdevumu uz citas sadaļas beigām.',
        'Laukā **Projekti** ierakstiet nosaukumu un nospiediet [[Enter]], lai to pievienotu; noklikšķiniet uz × pie projekta, lai to noņemtu.',
        'Ar pogu augšā uzdevumu var atzīmēt kā pabeigtu vai nepabeigtu.',
        'Lai dzēstu uzdevumu, augšā noklikšķiniet uz miskastes un apstipriniet. Tas tiek dzēsts visiem tāfeles lietotājiem.',
        'Paneli aizver ar X, noklikšķinot ārpus tā vai ar [[Escape]].',
      ],
    },
    {
      id: 'rules',
      title: 'Automatizācijas noteikumi',
      points: [
        'Galvenē noklikšķiniet **Pielāgot**, lai redzētu un pārvaldītu noteikumus. Noteikums nosaka: kad kaut kas attiecas uz uzdevumu, tad izdarīt kaut ko.',
        'Nosacījumi: **Termiņš ir šodien**, **Termiņš nākamo N dienu laikā** (N izvēlaties jūs), **Uzdevums ir nokavēts** un **Uzdevums ir pabeigts**.',
        'Darbības: pārvietot uzdevumu uz sadaļu vai atzīmēt to kā pabeigtu.',
        'Noteikumi tiek pārbaudīti no augšas uz leju, un **darbojas pirmais atbilstošais**. Jauni noteikumi tiek pievienoti apakšā.',
        'Noteikumi darbojas, ielādējot tāfeli un ikreiz, kad mainās kāds uzdevums. Pārvietojot uzdevumu ar roku, tie nedarbojas.',
        'Nelasītie uzdevumi sadaļā **Nesen piešķirtie** netiek aiztikti, līdz kāds tos atver, lai jaunus piešķīrumus vienmēr vispirms ieraudzītu.',
        'Pabeigtus uzdevumus ietekmē tikai nosacījums **Uzdevums ir pabeigts**.',
        'Ar slēdzi noteikumu var izslēgt, to nedzēšot, bet ar miskasti – dzēst.',
        '**Palaist noteikumus** uzreiz piemēro visus noteikumus visai tāfelei un parāda, cik uzdevumu pārvietots vai pabeigts.',
      ],
    },
    {
      id: 'appearance',
      title: 'Izskats un kopīgošana',
      points: [
        'Sānjoslas apakšā atveriet **Iestatījumi**, lai izvēlētos **Gaišs**, **Tumšs** vai **Sistēmas** (kā jūsu ierīcē).',
        'Valodu maina ar **EN / LV** blakus iestatījumiem.',
        'Tēma un valoda tiek saglabātas tikai šajā pārlūkā; kolēģiem paliek savas izvēles.',
        'Kontu nav. Tāfeli nosaka saite: pievienojot adresei `?board=komandas-nosaukums`, atveras atsevišķa tāfele. Bez tā atveras noklusējuma tāfele.',
        'Ikviens ar precīzu tāfeles saiti var redzēt un mainīt visu tajā, tāpēc neglabājiet šeit paroles vai citu sensitīvu informāciju.',
      ],
    },
    {
      id: 'shortcuts',
      title: 'Īsinājumtaustiņi',
      points: [],
    },
  ],
  shortcuts: [
    {
      keys: ['Enter'],
      action: 'Pievienot ierakstīto uzdevumu vai sadaļu; saglabāt nosaukumu; atvērt fokusēto uzdevumu',
    },
    { keys: ['Escape'], action: 'Atcelt rakstīšanu; aizvērt atvērto paneli; atcelt vilkšanu' },
    { keys: ['Tab'], action: 'Pārvietoties starp uzdevumiem un vadīklām' },
    { keys: ['Space'], action: 'Paņemt vai nomest fokusēto uzdevumu (Kārtot: Manuāli)' },
    { keys: ['↑', '↓', '←', '→'], action: 'Pārvietot paņemto uzdevumu' },
  ],
}

export const GUIDE: Record<Language, GuideContent> = { en, lv }
