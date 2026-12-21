import dayjs from "dayjs";
import {
  mockPersonalDetails,
  mockProgrammeMemberships
} from "../../mock-data/trainee-profile";
import { LTFT_ROTATION_WINDOW_URLS } from "../Constants";
import {
  buildLtftCctSnapshot,
  findAttachedCctCalculation,
  findLtftRotationWindowUrl,
  hasAttachedCctCalculationChanged,
  mapLtftDtoToObj,
  mapLtftObjToDto,
  populateLtftDraftNew,
  stampLtftStartDateOnSubmit
} from "../ltftUtilities";
import { mockCctCalculation } from "../../mock-data/mock-cct-calculations";
import {
  mockLtftDraftFirstSuccessSaveResponseDto,
  mockLtftDraftUpdatedPmFormDtoFirstSavePayload,
  mockLtftDraftUpdatedPmFormObjNoSave,
  mockLtftFormObjAfterFirstSave,
  mockLtftNewFormObj
} from "../../mock-data/mock-ltft-data";

describe("populateLtftDraftNew", () => {
  const personalDetails = mockPersonalDetails;
  const traineeTisId = "47165";
  it("should populate the ltft draft correctly", () => {
    const ltftDraft = populateLtftDraftNew(personalDetails, traineeTisId);

    const expectedLtftDraft = {
      ...mockLtftNewFormObj,
      personalDetails: {
        ...mockLtftNewFormObj.personalDetails,
        mobileNumber: "07465879348",
        gdcNumber: "",
        publicHealthNumber: ""
      }
    };
    expect(ltftDraft).toEqual(expectedLtftDraft);
  });
});

describe("mapLtftObjToDto", () => {
  it("should map LtftObj to DTO correctly", () => {
    const mappedDto = mapLtftObjToDto(mockLtftDraftUpdatedPmFormObjNoSave);
    expect(mappedDto).toEqual(mockLtftDraftUpdatedPmFormDtoFirstSavePayload);
    expect(mappedDto.programmeMembership).toMatchObject({
      name: "Cardiology",
      programmeNumber: "EOE8945"
    });
  });

  it("maps the No path (canGiveCompliantStartDate false) to exceptional true", () => {
    const noPath = {
      ...mockLtftDraftUpdatedPmFormObjNoSave,
      canGiveCompliantStartDate: false
    };
    expect(mapLtftObjToDto(noPath).exceptionalReasons?.exceptional).toBe(true);
  });

  it("maps the Yes path (canGiveCompliantStartDate true) to exceptional false", () => {
    const yesPath = {
      ...mockLtftDraftUpdatedPmFormObjNoSave,
      canGiveCompliantStartDate: true
    };
    expect(mapLtftObjToDto(yesPath).exceptionalReasons?.exceptional).toBe(
      false
    );
  });

  it("maps a legacy null through to exceptional null (no inversion)", () => {
    const legacy = {
      ...mockLtftDraftUpdatedPmFormObjNoSave,
      canGiveCompliantStartDate: null
    };
    expect(mapLtftObjToDto(legacy).exceptionalReasons?.exceptional).toBeNull();
  });

  it("maps the exceptional reasons text and date into the nested sub-object", () => {
    const noPath = {
      ...mockLtftDraftUpdatedPmFormObjNoSave,
      canGiveCompliantStartDate: false,
      exceptionalReasons: "Sudden disability",
      exceptionalReasonsDate: "2026-03-01"
    };
    expect(mapLtftObjToDto(noPath).exceptionalReasons).toEqual({
      exceptional: true,
      supportingInformation: "Sudden disability",
      startDate: "2026-03-01"
    });
  });
});

describe("mapDtoToLtftObj", () => {
  it("should map DTO to LtftObj correctly", () => {
    const ltftObj = mapLtftDtoToObj(mockLtftDraftFirstSuccessSaveResponseDto);
    expect(ltftObj).toEqual(mockLtftFormObjAfterFirstSave);
    expect(ltftObj).toMatchObject({
      pmName: "Cardiology",
      pmNumber: "EOE8945"
    });
  });

  it("maps exceptional true back to canGiveCompliantStartDate false (No path)", () => {
    const dto = {
      ...mockLtftDraftFirstSuccessSaveResponseDto,
      exceptionalReasons: {
        exceptional: true,
        supportingInformation: null,
        startDate: null
      }
    };
    expect(mapLtftDtoToObj(dto).canGiveCompliantStartDate).toBe(false);
  });

  it("maps exceptional false back to canGiveCompliantStartDate true (Yes path)", () => {
    const dto = {
      ...mockLtftDraftFirstSuccessSaveResponseDto,
      exceptionalReasons: {
        exceptional: false,
        supportingInformation: null,
        startDate: null
      }
    };
    expect(mapLtftDtoToObj(dto).canGiveCompliantStartDate).toBe(true);
  });

  it("maps a missing/null exceptional to canGiveCompliantStartDate null (legacy)", () => {
    expect(
      mapLtftDtoToObj(mockLtftDraftFirstSuccessSaveResponseDto)
        .canGiveCompliantStartDate
    ).toBeNull();
  });

  it("maps the nested sub-object back onto the flat FE fields", () => {
    const dto = {
      ...mockLtftDraftFirstSuccessSaveResponseDto,
      exceptionalReasons: {
        exceptional: true,
        supportingInformation: "Sudden disability",
        startDate: "2026-03-01"
      }
    };
    const ltftObj = mapLtftDtoToObj(dto);
    expect(ltftObj.exceptionalReasons).toBe("Sudden disability");
    expect(ltftObj.exceptionalReasonsDate).toBe("2026-03-01");
  });

  it("survives the BE returning a null exceptionalReasons sub-object", () => {
    const ltftObj = mapLtftDtoToObj({
      ...mockLtftDraftFirstSuccessSaveResponseDto,
      exceptionalReasons: null
    });
    expect(ltftObj.canGiveCompliantStartDate).toBeNull();
    expect(ltftObj.exceptionalReasons).toBeNull();
    expect(ltftObj.exceptionalReasonsDate).toBeNull();
  });
});

describe("stampLtftStartDateOnSubmit", () => {
  const compliantDate = dayjs().add(16, "week").format("YYYY-MM-DD");

  it("stamps the 16-week compliant date onto a No-path form with no startDate", () => {
    const noPath = {
      ...mockLtftNewFormObj,
      canGiveCompliantStartDate: false,
      startDate: null
    };
    const result = stampLtftStartDateOnSubmit(noPath);
    expect(result.startDate).toBe(compliantDate);
  });

  it("keeps an already-stamped startDate (re-derivation only follows a clear-on-edit)", () => {
    const previouslyStamped = dayjs().add(10, "week").format("YYYY-MM-DD");
    const noPath = {
      ...mockLtftNewFormObj,
      canGiveCompliantStartDate: false,
      startDate: previouslyStamped
    };
    const result = stampLtftStartDateOnSubmit(noPath);
    expect(result).toBe(noPath);
    expect(result.startDate).toBe(previouslyStamped);
  });

  it("leaves the Yes path untouched, where startDate is user-entered", () => {
    const yesPath = {
      ...mockLtftNewFormObj,
      canGiveCompliantStartDate: true,
      startDate: null
    };
    expect(stampLtftStartDateOnSubmit(yesPath)).toBe(yesPath);
  });

  it("leaves a form with the 16 weeks' notice question unanswered (canGiveCompliantStartDate null) untouched", () => {
    const unanswered = {
      ...mockLtftNewFormObj,
      canGiveCompliantStartDate: null,
      startDate: null
    };
    expect(stampLtftStartDateOnSubmit(unanswered)).toBe(unanswered);
  });
});

describe("buildLtftCctSnapshot", () => {
  it("points the snapshot at the calculation it was taken from", () => {
    const calculation = mockCctCalculation({ id: "abc-123" });

    expect(buildLtftCctSnapshot(calculation).calculationId).toBe("abc-123");
  });

  it("embeds the whole calculation, so the copy survives the original being deleted", () => {
    const calculation = mockCctCalculation();

    expect(buildLtftCctSnapshot(calculation).calculation).toEqual(calculation);
  });
});

describe("findAttachedCctCalculation", () => {
  const attached = mockCctCalculation({ id: "attached-id" });
  const snapshot = buildLtftCctSnapshot(attached);

  it("finds the saved calculation the snapshot was taken from", () => {
    const calculations = [mockCctCalculation({ id: "other-id" }), attached];

    expect(findAttachedCctCalculation(snapshot, calculations)).toBe(attached);
  });

  it("returns null when the saved calculation has been deleted", () => {
    const calculations = [mockCctCalculation({ id: "other-id" })];

    expect(findAttachedCctCalculation(snapshot, calculations)).toBeNull();
  });

  it("returns null when there are no saved calculations", () => {
    expect(findAttachedCctCalculation(snapshot, [])).toBeNull();
  });
});

describe("hasAttachedCctCalculationChanged", () => {
  const snapshot = buildLtftCctSnapshot(
    mockCctCalculation({ lastModified: "2026-10-28T12:00:00Z" })
  );

  it("is true when the saved calculation was edited after it was attached", () => {
    const edited = mockCctCalculation({
      lastModified: "2026-10-30T08:15:00Z"
    });

    expect(hasAttachedCctCalculationChanged(snapshot, edited)).toBe(true);
  });

  it("is false when the saved calculation is untouched", () => {
    const untouched = mockCctCalculation({
      lastModified: "2026-10-28T12:00:00Z"
    });

    expect(hasAttachedCctCalculationChanged(snapshot, untouched)).toBe(false);
  });

  // Note: the deleted notice covers this case instead, so the two can't both show.
  it("is false when the saved calculation has been deleted", () => {
    expect(hasAttachedCctCalculationChanged(snapshot, null)).toBe(false);
  });
});

describe("findLtftRotationWindowUrl", () => {
  const pmId = "test-pm-id";
  const makePms = (managingDeanery: string) => [
    { ...mockProgrammeMemberships[0], tisId: pmId, managingDeanery }
  ];

  it.each([
    ["North Central and East London", LTFT_ROTATION_WINDOW_URLS.London],
    ["North West London", LTFT_ROTATION_WINDOW_URLS.London],
    ["South London", LTFT_ROTATION_WINDOW_URLS.London],
    ["London LETBs", LTFT_ROTATION_WINDOW_URLS.London],
    ["East Midlands", LTFT_ROTATION_WINDOW_URLS.Midlands],
    ["West Midlands", LTFT_ROTATION_WINDOW_URLS.Midlands]
  ])("returns the rotation window url for '%s'", (deanery, expectedUrl) => {
    expect(findLtftRotationWindowUrl(pmId, makePms(deanery))).toEqual(
      expectedUrl
    );
  });

  it.each([
    "East of England",
    "Kent, Surrey and Sussex",
    "North East",
    "North West",
    "South West",
    "Thames Valley",
    "Wessex",
    "Yorkshire and the Humber",
    "Defence Postgraduate Medical Deanery"
  ])("returns undefined for '%s' (no rotation window)", deanery => {
    expect(findLtftRotationWindowUrl(pmId, makePms(deanery))).toBeUndefined();
  });

  it("returns undefined when the programme has no managing deanery", () => {
    expect(findLtftRotationWindowUrl(pmId, makePms(""))).toBeUndefined();
  });

  it("returns undefined when no programme matches the id", () => {
    expect(
      findLtftRotationWindowUrl("unknown-id", makePms("South London"))
    ).toBeUndefined();
  });

  it("returns undefined when no programme is selected", () => {
    expect(
      findLtftRotationWindowUrl(null, makePms("South London"))
    ).toBeUndefined();
  });

  it("returns undefined when there are no programmes", () => {
    expect(findLtftRotationWindowUrl(pmId, [])).toBeUndefined();
  });
});
