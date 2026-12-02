// Template: single-machine scheduling with exchange arguments.
// Signal: "jobs with a processing time and a deadline", "can all jobs finish on time?", "minimise the largest delay", "do as many jobs on time as possible", one job at a time, no release times.
// Assumes: jobs and returned job indices are 0-based; time starts at 0 (long long); min_rooms takes half-open intervals [a, b) (an end and a start at the same time do not overlap).
// Exposes:
//   edf_order(jobs)         job indices sorted by deadline (earliest deadline first, ties by index).
//   max_lateness(jobs, ord) max over jobs of (finish time - deadline) when run back to back in that order.
//   moore_hodgson(jobs)     indices of a largest set of jobs that can all finish on time; O(n log n).
//   min_rooms(iv)           interval partitioning: fewest rooms for half-open intervals [a, b) = max overlap.
// Invariant: EDF minimises the maximum lateness, so all jobs fit iff max_lateness(jobs, edf_order(jobs)) <= 0.
//   Moore-Hodgson keeps a set that fits in EDF order and, when one more job breaks it, drops the longest job.
// Complexity: O(n log n) each.
// Main trap: total time reaches n * max p (2e5 * 1e9): use long long. Finishing exactly at the deadline is on time.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/greedy/scheduling-exchange-arguments/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/greedy/scheduling-exchange-arguments/megalomania/

#include <algorithm>
#include <climits>
#include <iostream>
#include <numeric>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

struct Job {
    long long p, d;  // processing time, deadline
};

vector<int> edf_order(const vector<Job> &jobs) {
    vector<int> ord(jobs.size());
    iota(ord.begin(), ord.end(), 0);
    stable_sort(ord.begin(), ord.end(), [&](int x, int y) { return jobs[x].d < jobs[y].d; });
    return ord;
}

long long max_lateness(const vector<Job> &jobs, const vector<int> &ord) {
    long long t = 0, worst = LLONG_MIN;  // LLONG_MIN: no jobs
    for (int i : ord) {
        t += jobs[i].p;
        worst = max(worst, t - jobs[i].d);
    }
    return worst;
}

vector<int> moore_hodgson(const vector<Job> &jobs) {
    priority_queue<pair<long long, int>> kept;  // (p, index): the longest kept job on top
    long long t = 0;
    for (int i : edf_order(jobs)) {
        kept.push({jobs[i].p, i});
        t += jobs[i].p;
        if (t > jobs[i].d) {  // the kept set no longer fits: drop its longest job
            t -= kept.top().first;
            kept.pop();
        }
    }
    vector<int> on_time;
    for (; !kept.empty(); kept.pop()) on_time.push_back(kept.top().second);
    sort(on_time.begin(), on_time.end(), [&](int x, int y) { return jobs[x].d < jobs[y].d || (jobs[x].d == jobs[y].d && x < y); });
    return on_time;  // in EDF order: run them in this order, then the dropped jobs late
}

int min_rooms(const vector<pair<long long, long long>> &iv) {
    vector<pair<long long, int>> ev;  // (time, +1 start / -1 end); an end sorts before a start at equal times
    for (auto [a, b] : iv) {
        ev.push_back({a, +1});
        ev.push_back({b, -1});
    }
    sort(ev.begin(), ev.end());
    int cur = 0, best = 0;
    for (auto [x, delta] : ev) best = max(best, cur += delta);
    return best;
}

int main() {
    vector<Job> jobs = {{2, 4}, {1, 9}, {1, 8}, {4, 9}, {3, 12}};
    vector<int> ord = edf_order(jobs);
    cout << "EDF order:";
    for (int i : ord) cout << ' ' << i;
    cout << "\nmax lateness = " << max_lateness(jobs, ord) << (max_lateness(jobs, ord) <= 0 ? " (all on time)\n" : "\n");
    vector<Job> mh = {{4, 4}, {2, 5}, {2, 6}, {1, 6}, {3, 9}};
    cout << "Moore-Hodgson keeps " << moore_hodgson(mh).size() << " jobs\n";
    cout << "rooms = " << min_rooms({{1, 4}, {2, 5}, {4, 7}, {5, 6}}) << '\n';
    return 0;
}
