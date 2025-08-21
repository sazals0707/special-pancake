"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, BarChart3 } from "lucide-react";

export default function DealsAnalytics({ analytics, isLoading }) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(3)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                <div className="h-4 bg-gray-200 rounded animate-pulse w-24"></div>
              </CardTitle>
              <div className="h-4 w-4 bg-gray-200 rounded animate-pulse"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 rounded animate-pulse w-16"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="text-center py-12">
        <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          No Analytics Available
        </h3>
        <p className="text-gray-600">
          Create some deals to see analytics data.
        </p>
      </div>
    );
  }

  const { total_deals, deals_by_stage, deals_by_pipeline } = analytics;

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Deals</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-medium">{total_deals}</div>
            <p className="text-xs text-muted-foreground">
              Across all pipelines
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Pipelines
            </CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-medium">
              {Object.keys(deals_by_pipeline).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Pipelines with deals
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Stages</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-medium">
              {Object.keys(deals_by_stage).length}
            </div>
            <p className="text-xs text-muted-foreground">Stages with deals</p>
          </CardContent>
        </Card>
      </div>

      {/* Deals by Stage */}
      <Card>
        <CardHeader>
          <CardTitle>Deals by Stage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.entries(deals_by_stage).map(([stageName, data]) => (
              <div
                key={stageName}
                className="flex items-center justify-between"
              >
                <div className="flex items-center space-x-3">
                  <Badge variant="outline">{stageName}</Badge>
                  <span className="text-sm text-muted-foreground">
                    {data.count} deals
                  </span>
                </div>
              </div>
            ))}
            {Object.keys(deals_by_stage).length === 0 && (
              <div className="text-center py-4 text-gray-500">
                No deals found in any stage
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Deals by Pipeline */}
      <Card>
        <CardHeader>
          <CardTitle>Deals by Pipeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.entries(deals_by_pipeline).map(([pipelineName, data]) => (
              <div
                key={pipelineName}
                className="flex items-center justify-between"
              >
                <div className="flex items-center space-x-3">
                  <Badge variant="outline">{pipelineName}</Badge>
                  <span className="text-sm text-muted-foreground">
                    {data.count} deals
                  </span>
                </div>
              </div>
            ))}
            {Object.keys(deals_by_pipeline).length === 0 && (
              <div className="text-center py-4 text-gray-500">
                No deals found in any pipeline
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
