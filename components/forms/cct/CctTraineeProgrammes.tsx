import { useState } from "react";
import {
  Checkboxes,
  Details,
  InsetText,
  Table,
  Tag
} from "nhsuk-react-components";
import { Link } from "react-router-dom";
import { ProgrammeMembership } from "../../../models/ProgrammeMembership";
import { ProfileDateBoxedGroup } from "../../../models/TraineeProfile";
import { useAppSelector } from "../../../redux/hooks/hooks";
import { selectTraineeProfile } from "../../../redux/slices/traineeProfileSlice";
import { CCT_NO_VALUE } from "../../../utilities/CctConstants";
import { DateUtilities } from "../../../utilities/DateUtilities";
import { ProfileUtilities } from "../../../utilities/ProfileUtilities";

type ProgrammeGroup = keyof ProfileDateBoxedGroup;

const PROGRAMME_GROUPS: {
  group: ProgrammeGroup;
  label: string;
  status: string;
  tagColour: "green" | "blue" | "purple" | "grey";
}[] = [
  { group: "current", label: "Current", status: "Current", tagColour: "green" },
  {
    group: "upcoming",
    label: "Upcoming - within 12 weeks",
    status: "Upcoming",
    tagColour: "blue"
  },
  { group: "future", label: "Future", status: "Future", tagColour: "purple" },
  { group: "past", label: "Past", status: "Past", tagColour: "grey" }
];

const programmeSpecialties = ({ curricula }: ProgrammeMembership) => {
  const specialties = [
    ...new Set(curricula.map(({ curriculumSpecialty }) => curriculumSpecialty))
  ].filter(Boolean);
  return specialties.length > 0 ? specialties.join(", ") : CCT_NO_VALUE;
};

export function CctTraineeProgrammes() {
  const { programmeMemberships } = useAppSelector(selectTraineeProfile);
  const [shownGroups, setShownGroups] = useState<ProgrammeGroup[]>([
    "current",
    "upcoming"
  ]);

  if (programmeMemberships.length === 0) return null;

  const grouped = ProfileUtilities.groupDateBoxedByDate(programmeMemberships);
  const shownProgrammes = PROGRAMME_GROUPS.filter(({ group }) =>
    shownGroups.includes(group)
  ).flatMap(({ group, status, tagColour }) =>
    (grouped[group] as ProgrammeMembership[]).map(programme => ({
      programme,
      status,
      tagColour
    }))
  );

  const toggleGroup = (group: ProgrammeGroup) =>
    setShownGroups(groups =>
      groups.includes(group)
        ? groups.filter(shown => shown !== group)
        : [...groups, group]
    );

  return (
    <Details data-cy="cct-trainee-programmes">
      <Details.Summary>Your programmes on TIS Self-Service</Details.Summary>
      <Details.Text>
        <InsetText data-cy="cct-trainee-programmes-inset">
          <p>
            Below are the programmes your Local Office has recorded for you.
          </p>
          <p>
            Their specialty names and lengths may differ from those in this
            calculator.
          </p>
          <p>
            For example, this calculator uses the default programme length which
            may differ from the current <strong>End date</strong> recorded below
            (which might already include some CCT changes).
          </p>
          <p>
            <Link to="/programmes" data-cy="cct-trainee-programmes-link">
              View your full programme details
            </Link>
          </p>
        </InsetText>
        <Checkboxes
          small
          legend="Show programmes that are"
          legendProps={{ size: "s" }}
          idPrefix="cct-trainee-programmes"
        >
          {PROGRAMME_GROUPS.map(({ group, label }) => (
            <Checkboxes.Item
              key={group}
              value={group}
              checked={shownGroups.includes(group)}
              onChange={() => toggleGroup(group)}
              data-cy={`cct-trainee-programmes-${group}`}
            >
              {`${label} (${grouped[group].length})`}
            </Checkboxes.Item>
          ))}
        </Checkboxes>
        {shownProgrammes.length === 0 ? (
          <p className="nhsuk-hint" data-cy="cct-trainee-programmes-none">
            No programmes to show.
          </p>
        ) : (
          <Table responsive data-cy="cct-trainee-programmes-table">
            <Table.Head>
              <Table.Row>
                <Table.Cell>Programme</Table.Cell>
                <Table.Cell>Specialty</Table.Cell>
                <Table.Cell>Start date</Table.Cell>
                <Table.Cell>End date</Table.Cell>
                <Table.Cell>Status</Table.Cell>
              </Table.Row>
            </Table.Head>
            <Table.Body>
              {shownProgrammes.map(({ programme, status, tagColour }) => (
                <Table.Row
                  key={programme.tisId}
                  data-cy="cct-trainee-programmes-row"
                >
                  <Table.Cell>{programme.programmeName}</Table.Cell>
                  <Table.Cell>{programmeSpecialties(programme)}</Table.Cell>
                  <Table.Cell className="nhsuk-u-nowrap">
                    {DateUtilities.ToLocalDate(programme.startDate)}
                  </Table.Cell>
                  <Table.Cell className="nhsuk-u-nowrap">
                    {DateUtilities.ToLocalDate(programme.endDate)}
                  </Table.Cell>
                  <Table.Cell>
                    <Tag modifier={tagColour}>{status}</Tag>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        )}
      </Details.Text>
    </Details>
  );
}
