import { createPublicMetadata } from "@/lib/seo/metadata";

import LeadershipGovernancePage from "@/components/about/leadership/LeadershipGovernancePage";

const title = "Management Committee";
const path = "/about/leadership-governance/management-committee";
const description =
    "View the published profiles assigned to the Management Committee of Arazi Digital Media.";

export const metadata = createPublicMetadata({
    title: `${title} | Arazi Digital Media`,
    description,
    pathname: path,
});

export default function ManagementCommitteePage() {
    return (
        <LeadershipGovernancePage
            group="management"
            title={title}
            description={description}
        />
    );
}
