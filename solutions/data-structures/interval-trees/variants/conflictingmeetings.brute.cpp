// Brute force for Conflicting Meetings: a std::set of meetings scanned in (l, r) order for every query.
#include <cstdio>
#include <set>
#include <utility>
using namespace std;

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    set<pair<long long, long long>> s;
    char op[2];
    long long l, r;
    while (q--) {
        scanf("%1s %lld %lld", op, &l, &r);
        if (op[0] == '+') s.insert({l, r});
        else if (op[0] == '-') s.erase({l, r});
        else {
            bool found = false;
            for (auto [a, b] : s)
                if (a < r && l < b) {
                    printf("%lld %lld\n", a, b);
                    found = true;
                    break;
                }
            if (!found) printf("-1\n");
        }
    }
    return 0;
}
