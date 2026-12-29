/** Les quatre pages de commandes du jeu, dans l'ordre des lignes de StartPreset.4.start. */
export const PAGES = ["General", "Ship", "Srv", "OnFoot"] as const;
export type Page = (typeof PAGES)[number];

/** Une commande du jeu : son nom dans les fichiers .binds, son nom affiché et sa place dans les réglages du jeu. */
export type Command = {
	id: string;
	label: string;
	page: Page;
	group: string;
	/** Préréglage qui contient sa touche. C'est celui de la page, sauf pour les caméras du VRS et à pied. */
	preset: Page;
	/** Sert à piloter, conduire, marcher ou tourner la tête : ne pas la proposer sur le Stream Deck. */
	movement: boolean;
};

type Group = { page: Page; name: string; preset?: Page; movement?: boolean; commands: Record<string, string> };

/** Mêmes pages, mêmes rubriques et même ordre que les réglages du jeu. */
const GROUPS: Group[] = [
	{
		page: "General",
		name: "Interface mode",
		commands: {
			UI_Up: "UI up",
			UI_Down: "UI down",
			UI_Left: "UI left",
			UI_Right: "UI right",
			UI_Select: "UI select",
			UI_Back: "UI back",
			UI_Toggle: "UI toggle",
			CycleNextPanel: "Next panel tab",
			CyclePreviousPanel: "Previous panel tab",
			CycleNextPage: "Next page",
			CyclePreviousPage: "Previous page"
		}
	},
	{
		page: "General",
		name: "Galaxy map",
		commands: {
			CamPitchUp: "Map: pitch up",
			CamPitchDown: "Map: pitch down",
			CamYawLeft: "Map: yaw left",
			CamYawRight: "Map: yaw right",
			CamTranslateForward: "Map: move forward",
			CamTranslateBackward: "Map: move backward",
			CamTranslateLeft: "Map: move left",
			CamTranslateRight: "Map: move right",
			CamTranslateUp: "Map: move up",
			CamTranslateDown: "Map: move down",
			CamZoomIn: "Map: zoom in",
			CamZoomOut: "Map: zoom out",
			CamTranslateZHold: "Map: hold Z axis",
			GalaxyMapHome: "Galaxy map home"
		}
	},
	{
		page: "General",
		name: "Camera suite",
		commands: {
			PhotoCameraToggle: "Ship: external camera"
		}
	},
	{
		page: "General",
		name: "Camera suite",
		preset: "Srv",
		commands: {
			PhotoCameraToggle_Buggy: "SRV: external camera"
		}
	},
	{
		page: "General",
		name: "Camera suite",
		preset: "OnFoot",
		commands: {
			PhotoCameraToggle_Humanoid: "On foot: external camera"
		}
	},
	{
		page: "General",
		name: "Camera suite",
		commands: {
			VanityCameraScrollLeft: "Previous camera",
			VanityCameraScrollRight: "Next camera",
			ToggleFreeCam: "Free camera",
			VanityCameraOne: "Camera 1",
			VanityCameraTwo: "Camera 2",
			VanityCameraThree: "Camera 3",
			VanityCameraFour: "Camera 4",
			VanityCameraFive: "Camera 5",
			VanityCameraSix: "Camera 6",
			VanityCameraSeven: "Camera 7",
			VanityCameraEight: "Camera 8",
			VanityCameraNine: "Camera 9",
			VanityCameraTen: "Camera 10"
		}
	},
	{
		page: "General",
		name: "Free camera",
		commands: {
			FreeCamToggleHUD: "Camera: toggle HUD",
			FreeCamSpeedInc: "Camera: speed +",
			FreeCamSpeedDec: "Camera: speed -",
			ToggleReverseThrottleInputFreeCam: "Camera: reverse throttle",
			MoveFreeCamForward: "Camera: move forward",
			MoveFreeCamBackwards: "Camera: move backward",
			MoveFreeCamRight: "Camera: move right",
			MoveFreeCamLeft: "Camera: move left",
			MoveFreeCamUp: "Camera: move up",
			MoveFreeCamDown: "Camera: move down",
			PitchCameraUp: "Camera: pitch up",
			PitchCameraDown: "Camera: pitch down",
			YawCameraLeft: "Camera: yaw left",
			YawCameraRight: "Camera: yaw right",
			RollCameraLeft: "Camera: roll left",
			RollCameraRight: "Camera: roll right",
			ToggleRotationLock: "Camera: rotation lock",
			FixCameraRelativeToggle: "Camera: lock to vehicle",
			FixCameraWorldToggle: "Camera: lock to world",
			QuitCamera: "Camera: leave",
			ToggleAdvanceMode: "Camera: advanced mode",
			FreeCamZoomIn: "Camera: zoom in",
			FreeCamZoomOut: "Camera: zoom out",
			FStopDec: "Camera: blur +",
			FStopInc: "Camera: blur -"
		}
	},
	{
		page: "General",
		name: "Holo-Me",
		commands: {
			CommanderCreator_Undo: "Creator: undo",
			CommanderCreator_Redo: "Creator: redo",
			CommanderCreator_Rotation_MouseToggle: "Creator: mouse rotation"
		}
	},
	{
		page: "General",
		name: "Playlist",
		commands: {
			GalnetAudio_Play_Pause: "GalNet: play / pause",
			GalnetAudio_SkipForward: "GalNet: skip forward",
			GalnetAudio_SkipBackward: "GalNet: skip backward",
			GalnetAudio_ClearQueue: "GalNet: clear queue"
		}
	},
	{
		page: "General",
		name: "Store camera",
		commands: {
			StoreEnableRotation: "Store: enable rotation",
			StoreCamZoomIn: "Store: zoom in",
			StoreCamZoomOut: "Store: zoom out",
			StoreToggle: "Store: toggle preview"
		}
	},
	{
		page: "Ship",
		name: "Mouse controls",
		movement: true,
		commands: {
			MouseReset: "Reset mouse",
			BlockMouseDecay: "Block mouse decay"
		}
	},
	{
		page: "Ship",
		name: "Flight rotation",
		movement: true,
		commands: {
			YawLeftButton: "Yaw left",
			YawRightButton: "Yaw right",
			YawToRollButton: "Yaw into roll",
			RollLeftButton: "Roll left",
			RollRightButton: "Roll right",
			PitchUpButton: "Pitch up",
			PitchDownButton: "Pitch down"
		}
	},
	{
		page: "Ship",
		name: "Flight thrust",
		movement: true,
		commands: {
			LeftThrustButton: "Thrust left",
			RightThrustButton: "Thrust right",
			UpThrustButton: "Thrust up",
			DownThrustButton: "Thrust down",
			ForwardThrustButton: "Thrust forward",
			BackwardThrustButton: "Thrust backward"
		}
	},
	{
		page: "Ship",
		name: "Alternate flight controls",
		movement: true,
		commands: {
			UseAlternateFlightValuesToggle: "Alternate flight controls"
		}
	},
	{
		page: "Ship",
		name: "Flight throttle",
		movement: true,
		commands: {
			ToggleReverseThrottleInput: "Reverse throttle",
			ForwardKey: "Increase speed",
			BackwardKey: "Decrease speed",
			SetSpeedMinus100: "Speed -100%",
			SetSpeedMinus75: "Speed -75%",
			SetSpeedMinus50: "Speed -50%",
			SetSpeedMinus25: "Speed -25%",
			SetSpeedZero: "Speed 0%",
			SetSpeed25: "Speed 25%",
			SetSpeed50: "Speed 50%",
			SetSpeed75: "Speed 75%",
			SetSpeed100: "Speed 100%"
		}
	},
	{
		page: "Ship",
		name: "Flight landing overrides",
		movement: true,
		commands: {
			YawLeftButton_Landing: "Landing: yaw left",
			YawRightButton_Landing: "Landing: yaw right",
			PitchUpButton_Landing: "Landing: pitch up",
			PitchDownButton_Landing: "Landing: pitch down",
			RollLeftButton_Landing: "Landing: roll left",
			RollRightButton_Landing: "Landing: roll right",
			LeftThrustButton_Landing: "Landing: thrust left",
			RightThrustButton_Landing: "Landing: thrust right",
			UpThrustButton_Landing: "Landing: thrust up",
			DownThrustButton_Landing: "Landing: thrust down",
			ForwardThrustButton_Landing: "Landing: thrust forward",
			BackwardThrustButton_Landing: "Landing: thrust backward"
		}
	},
	{
		page: "Ship",
		name: "Flight miscellaneous",
		commands: {
			ToggleFlightAssist: "Flight assist",
			UseBoostJuice: "Engine boost",
			HyperSuperCombination: "Toggle FSD",
			Supercruise: "Supercruise",
			Hyperspace: "Hyperspace jump",
			DisableRotationCorrectToggle: "Rotational correction",
			OrbitLinesToggle: "Orbit lines"
		}
	},
	{
		page: "Ship",
		name: "Targeting",
		commands: {
			SelectTarget: "Target ahead",
			CycleNextTarget: "Next target",
			CyclePreviousTarget: "Previous target",
			SelectHighestThreat: "Highest threat",
			CycleNextHostileTarget: "Next hostile",
			CyclePreviousHostileTarget: "Previous hostile",
			TargetWingman0: "Teammate 1",
			TargetWingman1: "Teammate 2",
			TargetWingman2: "Teammate 3",
			SelectTargetsTarget: "Teammate's target",
			WingNavLock: "Wing nav-lock",
			CycleNextSubsystem: "Next subsystem",
			CyclePreviousSubsystem: "Previous subsystem",
			TargetNextRouteSystem: "Next system in route"
		}
	},
	{
		page: "Ship",
		name: "Weapons",
		commands: {
			PrimaryFire: "Primary fire",
			SecondaryFire: "Secondary fire",
			CycleFireGroupNext: "Next fire group",
			CycleFireGroupPrevious: "Previous fire group",
			DeployHardpointToggle: "Hardpoints"
		}
	},
	{
		page: "Ship",
		name: "Cooling",
		commands: {
			ToggleButtonUpInput: "Silent running",
			DeployHeatSink: "Heat sink"
		}
	},
	{
		page: "Ship",
		name: "Miscellaneous",
		commands: {
			ShipSpotLightToggle: "Ship lights",
			RadarIncreaseRange: "Sensor range +",
			RadarDecreaseRange: "Sensor range -",
			IncreaseEnginesPower: "Power to engines",
			IncreaseWeaponsPower: "Power to weapons",
			IncreaseSystemsPower: "Power to systems",
			ResetPowerDistribution: "Balance power",
			HMDReset: "Reset HMD orientation",
			ToggleCargoScoop: "Cargo scoop",
			EjectAllCargo: "Jettison all cargo",
			LandingGearToggle: "Landing gear",
			MicrophoneMute: "Mute microphone",
			UseShieldCell: "Shield cell",
			FireChaffLauncher: "Chaff",
			TriggerFieldNeutraliser: "Field neutraliser",
			ChargeECM: "ECM",
			WeaponColourToggle: "Weapon colour",
			EngineColourToggle: "Engine colour",
			NightVisionToggle: "Night vision",
			TriggerColonisationModule: "Colonisation module",
			TriggerScanNeutraliser: "Scan neutraliser"
		}
	},
	{
		page: "Ship",
		name: "Mode switches",
		commands: {
			UIFocus: "UI focus",
			FocusLeftPanel: "External panel (left)",
			FocusCommsPanel: "Comms panel",
			QuickCommsPanel: "Quick comms",
			FocusRadarPanel: "Role panel",
			FocusRightPanel: "Internal panel (right)",
			GalaxyMapOpen: "Galaxy map",
			SystemMapOpen: "System map",
			ShowPGScoreSummaryInput: "CQC score",
			HeadLookToggle: "Head look",
			Pause: "Game menu",
			FriendsMenu: "Friends menu",
			OpenCodexGoToDiscovery: "Codex",
			PlayerHUDModeToggle: "Analysis / combat mode",
			ExplorationFSSEnter: "FSS: enter"
		}
	},
	{
		page: "Ship",
		name: "Headlook mode",
		movement: true,
		commands: {
			HeadLookReset: "Reset head look",
			HeadLookPitchUp: "Look up",
			HeadLookPitchDown: "Look down",
			HeadLookYawLeft: "Look left",
			HeadLookYawRight: "Look right"
		}
	},
	{
		page: "Ship",
		name: "Multi-crew",
		commands: {
			MultiCrewToggleMode: "Multicrew: toggle mode",
			MultiCrewPrimaryFire: "Multicrew: primary fire",
			MultiCrewSecondaryFire: "Multicrew: secondary fire",
			MultiCrewPrimaryUtilityFire: "Multicrew: primary utility",
			MultiCrewSecondaryUtilityFire: "Multicrew: secondary utility",
			MultiCrewThirdPersonYawLeftButton: "Multicrew: view left",
			MultiCrewThirdPersonYawRightButton: "Multicrew: view right",
			MultiCrewThirdPersonPitchUpButton: "Multicrew: view up",
			MultiCrewThirdPersonPitchDownButton: "Multicrew: view down",
			MultiCrewThirdPersonFovOutButton: "Multicrew: zoom out",
			MultiCrewThirdPersonFovInButton: "Multicrew: zoom in",
			MultiCrewCockpitUICycleForward: "Multicrew: next UI",
			MultiCrewCockpitUICycleBackward: "Multicrew: previous UI"
		}
	},
	{
		page: "Ship",
		name: "Fighter orders",
		commands: {
			OrderRequestDock: "Fighter: recall",
			OrderDefensiveBehaviour: "Fighter: defend",
			OrderAggressiveBehaviour: "Fighter: engage at will",
			OrderFocusTarget: "Fighter: attack my target",
			OrderHoldFire: "Fighter: hold fire",
			OrderHoldPosition: "Fighter: hold position",
			OrderFollow: "Fighter: follow me",
			OpenOrders: "Fighter: open orders"
		}
	},
	{
		page: "Ship",
		name: "Full spectrum system scanner",
		commands: {
			ExplorationFSSCameraPitchIncreaseButton: "FSS: camera up",
			ExplorationFSSCameraPitchDecreaseButton: "FSS: camera down",
			ExplorationFSSCameraYawIncreaseButton: "FSS: camera right",
			ExplorationFSSCameraYawDecreaseButton: "FSS: camera left",
			ExplorationFSSZoomIn: "FSS: zoom in",
			ExplorationFSSZoomOut: "FSS: zoom out",
			ExplorationFSSMiniZoomIn: "FSS: stepped zoom in",
			ExplorationFSSMiniZoomOut: "FSS: stepped zoom out",
			ExplorationFSSRadioTuningX_Increase: "FSS: tuning right",
			ExplorationFSSRadioTuningX_Decrease: "FSS: tuning left",
			ExplorationFSSDiscoveryScan: "FSS: discovery scan",
			ExplorationFSSQuit: "FSS: leave",
			ExplorationFSSTarget: "FSS: target signal",
			ExplorationFSSShowHelp: "FSS: help"
		}
	},
	{
		page: "Ship",
		name: "Detailed surface scanner",
		commands: {
			ExplorationSAAChangeScannedAreaViewToggle: "DSS: front / back view",
			ExplorationSAAExitThirdPerson: "DSS: leave",
			ExplorationSAANextGenus: "DSS: next filter",
			ExplorationSAAPreviousGenus: "DSS: previous filter",
			SAAThirdPersonYawLeftButton: "DSS: view left",
			SAAThirdPersonYawRightButton: "DSS: view right",
			SAAThirdPersonPitchUpButton: "DSS: view up",
			SAAThirdPersonPitchDownButton: "DSS: view down",
			SAAThirdPersonFovOutButton: "DSS: zoom out",
			SAAThirdPersonFovInButton: "DSS: zoom in"
		}
	},
	{
		page: "Ship",
		name: "Settlement placement",
		commands: {
			PlaceSettlement: "Colony: place",
			ChangeConstructionOption: "Colony: change option",
			RotateSettlementLeft: "Colony: rotate left",
			RotateSettlementRight: "Colony: rotate right",
			ExitSettlementPlacementCamera: "Colony: leave placement",
			MovePlacementCamForward: "Colony: camera forward",
			MovePlacementCamBackwards: "Colony: camera backward",
			MovePlacementCamRight: "Colony: camera right",
			MovePlacementCamLeft: "Colony: camera left",
			MovePlacementCamUp: "Colony: camera up",
			MovePlacementCamDown: "Colony: camera down",
			PitchPlacementCameraUp: "Colony: pitch up",
			PitchPlacementCameraDown: "Colony: pitch down",
			YawPlacementCameraRight: "Colony: yaw right",
			YawPlacementCameraLeft: "Colony: yaw left",
			PlacementCamSpeedInc: "Colony: camera speed +",
			PlacementCamSpeedDec: "Colony: camera speed -"
		}
	},
	{
		page: "Srv",
		name: "Driving",
		commands: {
			ToggleDriveAssist: "SRV: drive assist",
			BuggyPrimaryFireButton: "SRV: primary fire",
			BuggySecondaryFireButton: "SRV: secondary fire",
			AutoBreakBuggyButton: "SRV: handbrake",
			HeadlightsBuggyButton: "SRV: lights",
			ToggleBuggyTurretButton: "SRV: turret",
			BuggyCycleFireGroupNext: "SRV: next fire group",
			BuggyCycleFireGroupPrevious: "SRV: previous fire group"
		}
	},
	{
		page: "Srv",
		name: "Driving",
		movement: true,
		commands: {
			SteerLeftButton: "SRV: steer left",
			SteerRightButton: "SRV: steer right",
			BuggyRollLeftButton: "SRV: roll left",
			BuggyRollRightButton: "SRV: roll right",
			BuggyPitchUpButton: "SRV: pitch up",
			BuggyPitchDownButton: "SRV: pitch down",
			VerticalThrustersButton: "SRV: vertical thrusters"
		}
	},
	{
		page: "Srv",
		name: "Driving targeting",
		commands: {
			SelectTarget_Buggy: "SRV: target ahead"
		}
	},
	{
		page: "Srv",
		name: "Driving turret controls",
		commands: {
			BuggyTurretYawLeftButton: "SRV: turret left",
			BuggyTurretYawRightButton: "SRV: turret right",
			BuggyTurretPitchUpButton: "SRV: turret up",
			BuggyTurretPitchDownButton: "SRV: turret down"
		}
	},
	{
		page: "Srv",
		name: "Drive throttle",
		movement: true,
		commands: {
			BuggyToggleReverseThrottleInput: "SRV: reverse throttle",
			IncreaseSpeedButtonMax: "SRV: accelerate",
			DecreaseSpeedButtonMax: "SRV: decelerate"
		}
	},
	{
		page: "Srv",
		name: "Driving miscellaneous",
		commands: {
			IncreaseEnginesPower_Buggy: "SRV: power to engines",
			IncreaseWeaponsPower_Buggy: "SRV: power to weapons",
			IncreaseSystemsPower_Buggy: "SRV: power to systems",
			ResetPowerDistribution_Buggy: "SRV: balance power",
			ToggleCargoScoop_Buggy: "SRV: cargo scoop",
			EjectAllCargo_Buggy: "SRV: jettison all cargo",
			RecallDismissShip: "SRV: recall / dismiss ship"
		}
	},
	{
		page: "Srv",
		name: "Driving mode switches",
		commands: {
			UIFocus_Buggy: "SRV: UI focus",
			FocusLeftPanel_Buggy: "SRV: external panel (left)",
			FocusCommsPanel_Buggy: "SRV: comms panel",
			QuickCommsPanel_Buggy: "SRV: quick comms",
			FocusRadarPanel_Buggy: "SRV: role panel",
			FocusRightPanel_Buggy: "SRV: internal panel (right)",
			GalaxyMapOpen_Buggy: "SRV: galaxy map",
			SystemMapOpen_Buggy: "SRV: system map",
			OpenCodexGoToDiscovery_Buggy: "SRV: codex",
			PlayerHUDModeToggle_Buggy: "SRV: analysis / combat mode",
			HeadLookToggle_Buggy: "SRV: head look"
		}
	},
	{
		page: "OnFoot",
		name: "Movement",
		movement: true,
		commands: {
			HumanoidForwardButton: "On foot: forward",
			HumanoidBackwardButton: "On foot: backward",
			HumanoidStrafeLeftButton: "On foot: strafe left",
			HumanoidStrafeRightButton: "On foot: strafe right",
			HumanoidRotateLeftButton: "On foot: turn left",
			HumanoidRotateRightButton: "On foot: turn right",
			HumanoidPitchUpButton: "On foot: look up",
			HumanoidPitchDownButton: "On foot: look down",
			HumanoidSprintButton: "On foot: sprint",
			HumanoidWalkButton: "On foot: walk",
			HumanoidCrouchButton: "On foot: crouch",
			HumanoidJumpButton: "On foot: jump"
		}
	},
	{
		page: "OnFoot",
		name: "Interaction",
		commands: {
			HumanoidPrimaryInteractButton: "On foot: primary interact",
			HumanoidSecondaryInteractButton: "On foot: secondary interact",
			HumanoidItemWheelButton: "On foot: item wheel",
			HumanoidEmoteWheelButton: "On foot: emote wheel",
			HumanoidUtilityWheelCycleMode: "On foot: wheel mode",
			HumanoidItemWheelButton_XLeft: "On foot: item wheel left",
			HumanoidItemWheelButton_XRight: "On foot: item wheel right",
			HumanoidItemWheelButton_YUp: "On foot: item wheel up",
			HumanoidItemWheelButton_YDown: "On foot: item wheel down"
		}
	},
	{
		page: "OnFoot",
		name: "Weapons",
		commands: {
			HumanoidPrimaryFireButton: "On foot: fire",
			HumanoidZoomButton: "On foot: aim",
			HumanoidThrowGrenadeButton: "On foot: throw grenade",
			HumanoidMeleeButton: "On foot: melee",
			HumanoidReloadButton: "On foot: reload",
			HumanoidSwitchWeapon: "On foot: switch weapon",
			HumanoidSelectPrimaryWeaponButton: "On foot: primary weapon",
			HumanoidSelectSecondaryWeaponButton: "On foot: secondary weapon",
			HumanoidSelectUtilityWeaponButton: "On foot: tool",
			HumanoidSelectNextWeaponButton: "On foot: next weapon",
			HumanoidSelectPreviousWeaponButton: "On foot: previous weapon",
			HumanoidHideWeaponButton: "On foot: holster weapon",
			HumanoidSelectNextGrenadeTypeButton: "On foot: next grenade",
			HumanoidSelectPreviousGrenadeTypeButton: "On foot: previous grenade"
		}
	},
	{
		page: "OnFoot",
		name: "Equipment",
		commands: {
			HumanoidToggleFlashlightButton: "On foot: flashlight",
			HumanoidToggleNightVisionButton: "On foot: night vision",
			HumanoidToggleShieldsButton: "On foot: shields",
			HumanoidClearAuthorityLevel: "On foot: clear stolen profile",
			HumanoidHealthPack: "On foot: medkit",
			HumanoidBattery: "On foot: energy cell",
			HumanoidSelectFragGrenade: "On foot: frag grenade",
			HumanoidSelectEMPGrenade: "On foot: EMP grenade",
			HumanoidSelectShieldGrenade: "On foot: shield grenade",
			HumanoidSwitchToRechargeTool: "On foot: energylink",
			HumanoidSwitchToCompAnalyser: "On foot: profile analyser",
			HumanoidSwitchToSuitTool: "On foot: suit tool",
			HumanoidToggleToolModeButton: "On foot: tool mode",
			HumanoidToggleMissionHelpPanelButton: "On foot: mission help",
			HumanoidPing: "On foot: ping"
		}
	},
	{
		page: "OnFoot",
		name: "Mode switches",
		commands: {
			GalaxyMapOpen_Humanoid: "On foot: galaxy map",
			SystemMapOpen_Humanoid: "On foot: system map",
			FocusCommsPanel_Humanoid: "On foot: comms panel",
			QuickCommsPanel_Humanoid: "On foot: quick comms",
			HumanoidOpenAccessPanelButton: "On foot: access panel",
			HumanoidConflictContextualUIButton: "On foot: conflict zone UI"
		}
	},
	{
		page: "OnFoot",
		name: "Emotes",
		commands: {
			HumanoidEmoteSlot1: "On foot: emote 1",
			HumanoidEmoteSlot2: "On foot: emote 2",
			HumanoidEmoteSlot3: "On foot: emote 3",
			HumanoidEmoteSlot4: "On foot: emote 4",
			HumanoidEmoteSlot5: "On foot: emote 5",
			HumanoidEmoteSlot6: "On foot: emote 6",
			HumanoidEmoteSlot7: "On foot: emote 7",
			HumanoidEmoteSlot8: "On foot: emote 8"
		}
	}
];

export const COMMANDS: Command[] = GROUPS.flatMap(({ page, name, preset = page, movement = false, commands }) =>
	Object.entries(commands).map(([id, label]) => ({ id, label, page, group: name, preset, movement }))
);

const BY_ID = new Map(COMMANDS.map((command) => [command.id, command]));

export const findCommand = (id: string): Command | undefined => BY_ID.get(id);
