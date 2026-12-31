import { Fieldset, Legend } from "nhsuk-react-components";
import { Route, Switch } from "react-router-dom";
import PageNotFound from "../../common/PageNotFound";
import { LtftHome } from "./LtftHome";
import { LtftForm } from "./LtftForm";
import { LtftFormView } from "./LtftFormView";
import { useAppSelector } from "../../../redux/hooks/hooks";
import { makeValidProgrammeOptions } from "../../../utilities/ltftUtilities";
import { selectPmsNotPast } from "../../../redux/slices/traineeProfileSlice";

export function Ltft() {
  const pmsNotPast = useAppSelector(selectPmsNotPast);
  const pmIdsFromFeatFlags =
    useAppSelector(
      state => state.user.features.forms.ltft.qualifyingProgrammes
    ) ?? [];
  const pmOptionsForLtft = makeValidProgrammeOptions(
    pmsNotPast,
    pmIdsFromFeatFlags
  );

  return (
    <>
      <Fieldset>
        <Legend
          isPageHeading
          data-cy="ltftHeading"
          style={{ color: "#005eb8" }}
          size="xl"
        >
          Less than full-time (LTFT) training
        </Legend>
      </Fieldset>
      <Switch>
        <Route
          exact
          path="/ltft"
          render={() => <LtftHome pmOptions={pmOptionsForLtft} />}
        />
        <Route
          exact
          path={["/ltft/new/create/:pageSlug?", "/ltft/:id/create/:pageSlug?"]}
          render={() => <LtftForm pmOptions={pmOptionsForLtft} />}
        />
        <Route
          exact
          path={["/ltft/new/view", "/ltft/:id/view"]}
          render={() => <LtftFormView />}
        />
        <Route path="/ltft/*" component={PageNotFound} />
      </Switch>
    </>
  );
}
