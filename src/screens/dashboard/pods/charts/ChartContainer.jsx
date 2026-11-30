import { Group, Paper } from "@mantine/core";
import { DistanceSNRChartPod } from "./DistanceSNRChartPod";
import { SpotRateChartPod } from "./SpotRateChartPod";
import { useSpotIntervalData } from "./useSpotIntervalData";
import { POD_WIDTH } from "@/consts/config";

export const ChartContainer = ({ spots, unitType }) => {
    const intervals = useSpotIntervalData(spots);

    return (
        <Group>
            <Paper withBorder radius="md" w={POD_WIDTH}>
                <DistanceSNRChartPod
                    unitType={unitType}
                    intervals={intervals}
                />
            </Paper>
            <Paper withBorder radius="md" w={POD_WIDTH}>
                <SpotRateChartPod unitType={unitType} intervals={intervals} />
            </Paper>
        </Group>
    );
};
